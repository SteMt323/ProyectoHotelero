#!/usr/bin/env bash
# PARTE 4. Genera un certificado autofirmado, activa HTTPS y redirige HTTP a HTTPS.
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root
[[ -f /etc/apache2/sites-available/bruma.conf ]] || error "Ejecuta primero 03-apache.sh"

IP=$(ip_servidor)

titulo "Generando certificado autofirmado (365 días) para bruma.local e IP $IP"
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout "$LLAVE" -out "$CERT" \
  -subj "/C=NI/ST=Rivas/L=San Juan del Sur/O=Bruma del Pacifico/CN=bruma.local" \
  -addext "subjectAltName=DNS:bruma.local,IP:$IP"
chmod 600 "$LLAVE"
chmod 644 "$CERT"
openssl x509 -in "$CERT" -noout -subject -dates -ext subjectAltName
ok "Llave privada solo legible por root: $(stat -c '%A %U' "$LLAVE")"

titulo "Activando HTTPS en Apache"
a2enmod ssl rewrite headers >/dev/null
cp "$DIR_SCRIPTS/apache/bruma-ssl.conf" /etc/apache2/sites-available/bruma-ssl.conf
cp "$DIR_SCRIPTS/apache/redireccion.conf" /etc/apache2/sites-available/bruma.conf
a2ensite bruma bruma-ssl >/dev/null
apache2ctl configtest
systemctl restart apache2
ok "HTTPS activo en el puerto 443"

titulo "Pruebas locales"
echo "http://$IP/     -> $(curl -s -o /dev/null -w '%{http_code} hacia %{redirect_url}' "http://$IP/")  (esperado 301 hacia https)"
echo "https://$IP/    -> $(curl -sk -o /dev/null -w '%{http_code}' "https://$IP/")  (esperado 200)"
echo "https://$IP/xyz -> $(curl -sk -o /dev/null -w '%{http_code}' "https://$IP/xyz")  (esperado 404 con la página del hotel)"
echo "API por HTTPS   -> $(curl -sk -o /dev/null -w '%{http_code}' "https://$IP/api/habitaciones")  (esperado 200)"
ok "Abre en el cliente: https://$IP/ (el navegador avisará que el certificado es autofirmado; es normal)"
