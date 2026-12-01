#!/usr/bin/env bash
# PARTE 7. Respaldo de configuración y contenido del servidor:
# configuración de red, Apache, FTP, certificado, API y su servicio, el sitio
# y un volcado de la base de datos PostgreSQL (reservas y mensajes).
#
# Restaurar un respaldo:
#   sudo tar -xzpf /var/backups/bruma/respaldo-bruma-FECHA.tar.gz -C /
#   sudo -u postgres pg_restore --clean --if-exists -d hotel /var/backups/bruma/hotel-FECHA.dump
#   sudo systemctl daemon-reload
#   sudo systemctl restart apache2 vsftpd hotel-api
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root
cd /

DESTINO=/var/backups/bruma
FECHA=$(date +%Y%m%d-%H%M%S)
ARCHIVO="$DESTINO/respaldo-bruma-$FECHA.tar.gz"
VOLCADO="$DESTINO/hotel-$FECHA.dump"
mkdir -p "$DESTINO"
chmod 700 "$DESTINO"

titulo "Volcado de la base de datos $BD_NOMBRE"
sudo -u postgres pg_dump -Fc "$BD_NOMBRE" > "$VOLCADO"
ok "Volcado: $VOLCADO ($(du -h "$VOLCADO" | cut -f1))"
pg_restore -l "$VOLCADO" | grep -E 'TABLE DATA' || true

titulo "Creando $ARCHIVO"
tar --ignore-failed-read -czpf "$ARCHIVO" \
  /etc/netplan \
  /etc/apache2 \
  /etc/vsftpd.conf /etc/vsftpd.userlist \
  "$CERT" "$LLAVE" \
  /etc/hotel-api /etc/systemd/system/hotel-api.service "$API_DIR/hotel-api" \
  "$SITIO" \
  "$VOLCADO"
( cd "$DESTINO" && sha256sum "$(basename "$ARCHIVO")" > "$(basename "$ARCHIVO").sha256" )
chmod 600 "$ARCHIVO" "$ARCHIVO.sha256" "$VOLCADO"

ls -lh "$DESTINO"
echo
echo "Contenido (primeras líneas):"
tar -tzf "$ARCHIVO" | head -30
echo "Total de entradas: $(tar -tzf "$ARCHIVO" | wc -l)"

titulo "Verificando integridad"
( cd "$DESTINO" && sha256sum -c "$(basename "$ARCHIVO").sha256" )

# Copia para el usuario administrador, así se puede descargar al cliente con WinSCP o scp
if [[ -n "${SUDO_USER:-}" && "$SUDO_USER" != root ]]; then
  CASA=$(getent passwd "$SUDO_USER" | cut -d: -f6)
  mkdir -p "$CASA/respaldos"
  cp "$ARCHIVO" "$ARCHIVO.sha256" "$CASA/respaldos/"
  chown -R "$SUDO_USER:$SUDO_USER" "$CASA/respaldos"
  chmod 700 "$CASA/respaldos"
  ok "Copia en $CASA/respaldos/ (descargable con WinSCP o scp)"
fi
ok "Respaldo listo"
