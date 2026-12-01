#!/usr/bin/env bash
# PARTE 3. Instala Apache, publica el frontend, conecta /api con el backend,
# aplica permisos, página 404 y registros propios.
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root

titulo "Instalando Apache"
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y apache2 curl
systemctl enable --now apache2
apache2 -v | head -1

titulo "Grupo compartido $GRUPO_WEB"
getent group "$GRUPO_WEB" >/dev/null || groupadd "$GRUPO_WEB"
usermod -aG "$GRUPO_WEB" www-data
ok "www-data pertenece a $GRUPO_WEB"

titulo "Copiando el frontend a $SITIO"
[[ -f "$DIR_REPO/dist/index.html" ]] || error "No encuentro $DIR_REPO/dist/index.html"
mkdir -p "$SITIO"
cp -r "$DIR_REPO/dist/." "$SITIO/"
# El frontend se compiló apuntando a http://localhost:8080, que en el navegador del cliente
# sería el propio cliente. Se cambia por rutas relativas (/api/...) del mismo servidor.
sed -i 's#http://localhost:8080##g' "$SITIO"/assets/*.js
if grep -q 'localhost:8080' "$SITIO"/assets/*.js; then aviso "Quedó alguna referencia a localhost:8080"; else ok "El frontend llama a /api del mismo servidor"; fi
ok "Sitio copiado ($(du -sh "$SITIO" | cut -f1))"

titulo "Permisos"
bash "$DIR_SCRIPTS/permisos.sh"

titulo "Configurando el VirtualHost"
cp "$DIR_SCRIPTS/apache/bruma.conf" /etc/apache2/sites-available/bruma.conf
cp "$DIR_SCRIPTS/apache/seguridad.conf" /etc/apache2/conf-available/bruma-seguridad.conf
# Ocultar versión de Apache y sistema operativo en cabeceras y páginas de error
sed -i 's/^ServerTokens .*/ServerTokens Prod/; s/^ServerSignature .*/ServerSignature Off/' /etc/apache2/conf-available/security.conf
a2enmod headers proxy proxy_http >/dev/null
a2enconf bruma-seguridad >/dev/null
a2dissite 000-default >/dev/null || true
a2ensite bruma >/dev/null
apache2ctl configtest
systemctl restart apache2
ok "Sitio bruma habilitado y sitio por defecto deshabilitado"

titulo "Pruebas locales"
echo "Inicio:          $(curl -s -o /dev/null -w '%{http_code}' http://localhost/)  (esperado 200)"
echo "Habitaciones:    $(curl -s -o /dev/null -w '%{http_code}' http://localhost/habitaciones/)  (esperado 200)"
echo "No existe:       $(curl -s -o /dev/null -w '%{http_code}' http://localhost/no-existe)  (esperado 404)"
curl -s http://localhost/no-existe | grep -o '<title>[^<]*</title>' || true
echo "Listado /media/: $(curl -s -o /dev/null -w '%{http_code}' http://localhost/media/)  (esperado 403, listado bloqueado)"
echo "API por Apache:  $(curl -s -o /dev/null -w '%{http_code}' http://localhost/api/habitaciones)  (esperado 200)"
echo "Salud de la API: $(curl -s http://localhost/health)"
ok "Abre en el navegador del cliente: http://$(ip_servidor)/"
