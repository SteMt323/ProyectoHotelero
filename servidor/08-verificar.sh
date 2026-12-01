#!/usr/bin/env bash
# PARTE 8. Reúne evidencias de funcionamiento en un archivo de texto.
# Incluye una prueba opcional de FTP que demuestra los permisos:
# subir a la raíz del sitio debe FALLAR y subir a media/ debe FUNCIONAR.
set -uo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root
cd /

IP=$(ip_servidor)
CASA=$(getent passwd "${SUDO_USER:-root}" | cut -d: -f6)
mkdir -p "$CASA/evidencias"
INFORME="$CASA/evidencias/evidencias-$(date +%Y%m%d-%H%M%S).txt"

# Prueba FTP opcional (pide la contraseña antes de empezar el informe)
read -rsp "Contraseña de $USUARIO_FTP para probar FTP (Enter para omitir): " CLAVE_FTP; echo

seccion() { printf '\n==================== %s ====================\n' "$*"; }
cmd() { printf '\n$ %s\n' "$*"; bash -c "$*" 2>&1; }

{
  echo "EVIDENCIAS DEL SERVIDOR BRUMA DEL PACÍFICO"
  echo "Fecha: $(date)   Equipo: $(hostname)   IP: $IP"
  cmd "lsb_release -ds"

  seccion "1. IP FIJA"
  cmd "ip -4 addr show scope global"
  cmd "ip route | grep default"
  cmd "cat /etc/netplan/01-ip-fija.yaml"

  seccion "2. SERVICIOS ACTIVOS Y PUERTOS"
  cmd "systemctl is-active apache2 vsftpd postgresql hotel-api"
  cmd "systemctl is-enabled apache2 vsftpd postgresql hotel-api"
  cmd "ss -tlnp | grep -E ':(21|80|443|5432|$API_PUERTO) '"

  seccion "2B. BACKEND (API GO + POSTGRESQL) A TRAVÉS DE APACHE"
  cmd "curl -sk https://$IP/health"
  cmd "curl -sk https://$IP/api/habitaciones | grep -o '\"id\":\"[^\"]*\"' | sort -u"
  ENTRADA=$(date -d '+60 days' +%F); SALIDA=$(date -d '+62 days' +%F)
  echo; echo "Reserva de prueba ($ENTRADA a $SALIDA):"
  RESPUESTA=$(curl -sk -X POST "https://$IP/api/reservas" -H 'Content-Type: application/json' \
    -d "{\"habitacion\":\"jardin\",\"entrada\":\"$ENTRADA\",\"salida\":\"$SALIDA\",\"huespedes\":1,\"nombre\":\"Prueba de evidencia\",\"correo\":\"prueba@bruma.local\",\"telefono\":\"+505 8888 8888\"}" \
    -w '\nCódigo HTTP: %{http_code}')
  echo "$RESPUESTA"
  CODIGO=$(echo "$RESPUESTA" | grep -o '"codigo":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [[ -n "$CODIGO" ]]; then
    echo; echo "Consulta de la reserva $CODIGO:"
    curl -sk "https://$IP/api/reservas/$CODIGO?correo=prueba@bruma.local" -w '\nCódigo HTTP: %{http_code}\n'
    echo; echo "Cancelación de la reserva de prueba:"
    curl -sk -X DELETE "https://$IP/api/reservas/$CODIGO?correo=prueba@bruma.local" -w '\nCódigo HTTP: %{http_code}\n'
  fi
  echo; echo "Validación (correo inválido, se espera 422):"
  curl -sk -X POST "https://$IP/api/reservas" -H 'Content-Type: application/json' \
    -d '{"habitacion":"jardin","entrada":"2020-01-01","salida":"2020-01-02","huespedes":1,"nombre":"X","correo":"no-es-correo","telefono":"1"}' \
    -w '\nCódigo HTTP: %{http_code}\n'
  echo; echo "Panel admin sin token (se espera 401):"
  curl -sk -o /dev/null -w 'Código HTTP: %{http_code}\n' "https://$IP/api/admin/reservas"
  TOKEN=$(grep '^ADMIN_TOKEN=' "$API_ENV" | cut -d= -f2)
  echo "Panel admin con token (se espera 200):"
  curl -sk -o /dev/null -w 'Código HTTP: %{http_code}\n' -H "Authorization: Bearer $TOKEN" "https://$IP/api/admin/reservas"
  cmd "sudo -u postgres psql -d $BD_NOMBRE -c '\\dt'"
  cmd "sudo -u postgres psql -d $BD_NOMBRE -c 'SELECT count(*) AS reservas FROM reservations;'"
  cmd "stat -c '%A %U:%G %n' $API_ENV $API_DIR/hotel-api"

  seccion "3. APACHE"
  cmd "apache2 -v"
  cmd "apache2ctl -S"
  cmd "apache2ctl -M | grep -E 'ssl|rewrite|headers'"

  seccion "4. SITIO Y HTTPS"
  cmd "curl -sI http://$IP/ | head -5"
  cmd "curl -skI https://$IP/"
  cmd "curl -sk https://$IP/ | grep -o '<title>[^<]*</title>'"
  cmd "openssl x509 -in $CERT -noout -subject -issuer -dates -ext subjectAltName"
  cmd "echo | openssl s_client -connect $IP:443 2>/dev/null | grep -E 'Protocol|Cipher' | head -2"

  seccion "5. PÁGINA DE ERROR PERSONALIZADA"
  cmd "curl -sk -o /dev/null -w 'Código HTTP: %{http_code}\n' https://$IP/pagina-que-no-existe"
  cmd "curl -sk https://$IP/pagina-que-no-existe | grep -oE '<title>[^<]*</title>|Error 404|Página no encontrada' | sort -u"
  cmd "grep -h ErrorDocument /etc/apache2/sites-enabled/*.conf"

  seccion "6. PERMISOS"
  cmd "getent group $GRUPO_WEB"
  cmd "getent passwd $USUARIO_FTP"
  cmd "ls -la $SITIO"
  cmd "ls -la $SITIO/media | head -8"
  cmd "namei -l $SITIO/media"
  cmd "stat -c '%A %U:%G %n' $LLAVE $CERT"

  seccion "7. FTP"
  cmd "grep -vE '^\s*(#|$)' /etc/vsftpd.conf"
  cmd "cat /etc/vsftpd.userlist"
  if [[ -n "$CLAVE_FTP" ]]; then
    NETRC=$(mktemp); chmod 600 "$NETRC"
    printf 'machine %s login %s password %s\n' "$IP" "$USUARIO_FTP" "$CLAVE_FTP" > "$NETRC"
    PRUEBA=$(mktemp); echo "Prueba FTP $(date)" > "$PRUEBA"
    echo; echo "Listado de la raíz vista por FTP (con TLS):"
    curl -s --ssl-reqd -k --netrc-file "$NETRC" "ftp://$IP/" --list-only 2>&1
    echo; echo "Subir a la raíz del sitio (DEBE FALLAR por permisos):"
    curl -s --ssl-reqd -k --netrc-file "$NETRC" -T "$PRUEBA" "ftp://$IP/prueba-raiz.txt" -w 'Código FTP: %{response_code}\n' 2>&1 || true
    echo; echo "Subir a media/ (DEBE FUNCIONAR):"
    curl -s --ssl-reqd -k --netrc-file "$NETRC" -T "$PRUEBA" "ftp://$IP/media/prueba-ftp.txt" -w 'Código FTP: %{response_code}\n' 2>&1 || true
    echo; echo "El archivo subido se ve desde la web:"
    curl -sk -w '\nCódigo HTTP: %{http_code}\n' "https://$IP/media/prueba-ftp.txt"
    cmd "ls -l $SITIO/media/prueba-ftp.txt"
    echo; echo "Intento de salir del chroot (debe seguir mostrando solo el sitio):"
    curl -s --ssl-reqd -k --netrc-file "$NETRC" "ftp://$IP/../../etc/" --list-only 2>&1 | head -5
    rm -f "$NETRC" "$PRUEBA"
  else
    echo "(Prueba FTP omitida)"
  fi

  seccion "8. FIREWALL"
  cmd "ufw status verbose"

  seccion "9. REGISTROS (LOGS)"
  cmd "ls -lh /var/log/apache2/"
  cmd "tail -n 15 /var/log/apache2/bruma_ssl_access.log"
  cmd "tail -n 10 /var/log/apache2/bruma_access.log"
  cmd "tail -n 10 /var/log/apache2/bruma_ssl_error.log"
  cmd "tail -n 15 /var/log/vsftpd.log"
  cmd "journalctl -u hotel-api -n 15 --no-pager"

  seccion "10. RESPALDOS"
  cmd "ls -lh /var/backups/bruma/"
} | tee "$INFORME"

chown "${SUDO_USER:-root}:" "$INFORME" 2>/dev/null || true
echo
ok "Evidencias guardadas en $INFORME"
