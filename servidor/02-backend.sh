#!/usr/bin/env bash
# PARTE 2. Backend: PostgreSQL, Go, compilación de la API y servicio systemd.
#
# Resultado: la API queda corriendo en 127.0.0.1:8080 como servicio "hotel-api",
# arranca sola con el servidor y guarda reservas y mensajes en PostgreSQL.
# El público nunca entra directo al 8080: Apache la publica en /api (Parte 3).
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root
cd /   # evita avisos de "could not change directory" al usar sudo -u postgres

titulo "Instalando PostgreSQL y herramientas"
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql git curl ca-certificates openssl
systemctl enable --now postgresql
sudo -u postgres psql -tAc "SELECT version();"

titulo "Descargando el código de la API"
mkdir -p "$API_DIR"
if [[ -d "$API_DIR/src/.git" ]]; then
  git -C "$API_DIR/src" pull --ff-only
else
  git clone --depth 1 "$API_REPO" "$API_DIR/src"
fi
git -C "$API_DIR/src" log --oneline -1

titulo "Instalando Go (la versión exacta que pide go.mod)"
VERSION_GO=$(awk '/^go /{print $2; exit}' "$API_DIR/src/go.mod")
if ! /usr/local/go/bin/go version 2>/dev/null | grep -q "go$VERSION_GO "; then
  ARQ=$(dpkg --print-architecture)
  echo "Descargando go$VERSION_GO para $ARQ desde go.dev"
  curl -fSL -o /tmp/go.tgz "https://go.dev/dl/go$VERSION_GO.linux-$ARQ.tar.gz"
  rm -rf /usr/local/go
  tar -C /usr/local -xzf /tmp/go.tgz
  rm -f /tmp/go.tgz
fi
/usr/local/go/bin/go version

titulo "Compilando la API"
cd "$API_DIR/src"
if GOTOOLCHAIN=local /usr/local/go/bin/go test ./...; then ok "Pruebas de la API superadas"; else aviso "Fallaron pruebas de la API (se continúa)"; fi
GOTOOLCHAIN=local CGO_ENABLED=0 /usr/local/go/bin/go build -trimpath -ldflags='-s -w' -o "$API_DIR/hotel-api" .
cd /
ok "Binario: $API_DIR/hotel-api ($(du -h "$API_DIR/hotel-api" | cut -f1))"

titulo "Usuario de sistema $API_USUARIO"
id "$API_USUARIO" >/dev/null 2>&1 || useradd --system --home-dir "$API_DIR" --shell /usr/sbin/nologin "$API_USUARIO"
chown -R root:"$API_USUARIO" "$API_DIR"
chmod 750 "$API_DIR" "$API_DIR/hotel-api"
id "$API_USUARIO"

titulo "Base de datos y credenciales"
mkdir -p "$(dirname "$API_ENV")"
if [[ ! -f "$API_ENV" ]]; then
  CLAVE_BD=$(openssl rand -hex 16)
  TOKEN_ADMIN=$(openssl rand -hex 24)
  if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$BD_USUARIO'" | grep -q 1; then
    sudo -u postgres psql -qc "ALTER ROLE $BD_USUARIO WITH LOGIN PASSWORD '$CLAVE_BD';"
  else
    sudo -u postgres psql -qc "CREATE ROLE $BD_USUARIO WITH LOGIN PASSWORD '$CLAVE_BD';"
  fi
  IP=$(ip_servidor)
  cat > "$API_ENV" <<EOF
# Variables de la API del hotel. Contiene secretos: solo root y $API_USUARIO pueden leerlo.
DATABASE_URL=postgres://$BD_USUARIO:$CLAVE_BD@127.0.0.1:5432/$BD_NOMBRE?sslmode=disable
PORT=$API_PUERTO
CORS_ORIGINS=https://$IP,https://bruma.local,http://$IP
ADMIN_TOKEN=$TOKEN_ADMIN
GIN_MODE=release
EOF
  ok "Credenciales generadas en $API_ENV"
else
  ok "Ya existía $API_ENV, se conserva"
fi
chown root:"$API_USUARIO" "$API_ENV"
chmod 640 "$API_ENV"
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$BD_NOMBRE'" | grep -q 1 \
  || sudo -u postgres createdb -O "$BD_USUARIO" "$BD_NOMBRE"
ok "Base de datos $BD_NOMBRE con dueño $BD_USUARIO"

titulo "Servicio systemd hotel-api"
cp "$DIR_SCRIPTS/api/hotel-api.service" /etc/systemd/system/hotel-api.service
systemctl daemon-reload
systemctl enable hotel-api >/dev/null
systemctl restart hotel-api
for _ in $(seq 1 15); do
  curl -fs "http://127.0.0.1:$API_PUERTO/health" >/dev/null 2>&1 && break
  sleep 1
done
systemctl --no-pager --lines=8 status hotel-api || true

titulo "Pruebas locales de la API"
curl -fs "http://127.0.0.1:$API_PUERTO/health" && echo || { journalctl -u hotel-api -n 30 --no-pager; error "La API no responde"; }
echo "Habitaciones en la base de datos:"
curl -fs "http://127.0.0.1:$API_PUERTO/api/habitaciones" | grep -o '"id":"[^"]*"' | sort -u || true
sudo -u postgres psql -d "$BD_NOMBRE" -c '\dt'
echo
ok "Backend listo. Token de administrador (anótalo): $(grep '^ADMIN_TOKEN=' "$API_ENV" | cut -d= -f2)"
