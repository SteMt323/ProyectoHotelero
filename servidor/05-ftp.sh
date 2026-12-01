#!/usr/bin/env bash
# PARTE 5. Instala vsftpd y crea el usuario FTP restringido ftphotel.
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root
[[ -d "$SITIO" ]] || error "Ejecuta primero 03-apache.sh"
[[ -f "$CERT" ]] || error "Ejecuta primero 04-https.sh (el FTP usa el mismo certificado)"

titulo "Instalando vsftpd"
DEBIAN_FRONTEND=noninteractive apt-get install -y vsftpd
[[ -f /etc/vsftpd.conf.original ]] || cp /etc/vsftpd.conf /etc/vsftpd.conf.original
cp "$DIR_SCRIPTS/ftp/vsftpd.conf" /etc/vsftpd.conf
ok "Configuración instalada (original en /etc/vsftpd.conf.original)"

titulo "Usuario restringido $USUARIO_FTP"
# vsftpd solo acepta usuarios cuya shell esté en /etc/shells
grep -qx /usr/sbin/nologin /etc/shells || echo /usr/sbin/nologin >> /etc/shells
if ! id "$USUARIO_FTP" >/dev/null 2>&1; then
  # Carpeta personal = el sitio. Shell nologin = no puede entrar por consola ni SSH.
  useradd -d "$SITIO" -s /usr/sbin/nologin -G "$GRUPO_WEB" -c "Usuario FTP del sitio" "$USUARIO_FTP"
  ok "Usuario creado"
  echo "Escribe la contraseña para $USUARIO_FTP (no se ve al escribir):"
  until passwd "$USUARIO_FTP"; do echo "Las contraseñas no coincidieron, intenta de nuevo."; done
else
  usermod -d "$SITIO" -s /usr/sbin/nologin -aG "$GRUPO_WEB" "$USUARIO_FTP"
  ok "El usuario ya existía; se ajustaron carpeta, shell y grupo"
fi
echo "$USUARIO_FTP" > /etc/vsftpd.userlist
getent passwd "$USUARIO_FTP"
id "$USUARIO_FTP"

titulo "Permisos"
bash "$DIR_SCRIPTS/permisos.sh"

titulo "Iniciando vsftpd"
systemctl enable vsftpd >/dev/null
systemctl restart vsftpd
sleep 1
systemctl is-active vsftpd >/dev/null || { journalctl -u vsftpd -n 20 --no-pager; error "vsftpd no arrancó"; }
ss -tlnp | grep ':21 ' || true
ok "FTP activo. Desde el cliente usa FileZilla: servidor $(ip_servidor), usuario $USUARIO_FTP, puerto 21"
