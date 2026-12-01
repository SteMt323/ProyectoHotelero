#!/usr/bin/env bash
# Aplica el modelo de permisos del sitio. Lo llaman 03-apache.sh y 05-ftp.sh,
# pero también se puede ejecutar solo: sudo bash permisos.sh
#
# Modelo:
#   Dueño root, grupo hotelweb (miembros: www-data y ftphotel). Otros usuarios: sin acceso.
#   Carpetas 750 y archivos 640: Apache solo puede LEER, nunca modificar el sitio.
#   Solo media/ y contenido.json pertenecen a ftphotel, para subir imágenes y contenido por FTP.
#   La raíz del sitio no es escribible por ftphotel (requisito del chroot de vsftpd).
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root

[[ -d "$SITIO" ]] || error "No existe $SITIO. Ejecuta primero 03-apache.sh"

chown -R root:"$GRUPO_WEB" "$SITIO"
find "$SITIO" -type d -exec chmod 750 {} +
find "$SITIO" -type f -exec chmod 640 {} +
ok "Sitio: root:$GRUPO_WEB, carpetas 750, archivos 640"

if id "$USUARIO_FTP" >/dev/null 2>&1; then
  mkdir -p "$SITIO/media"
  chown -R "$USUARIO_FTP:$GRUPO_WEB" "$SITIO/media"
  # El bit setgid (2) hace que lo que se suba herede el grupo hotelweb y Apache lo pueda leer.
  find "$SITIO/media" -type d -exec chmod 2750 {} +
  find "$SITIO/media" -type f -exec chmod 640 {} +
  if [[ -f "$SITIO/contenido.json" ]]; then
    chown "$USUARIO_FTP:$GRUPO_WEB" "$SITIO/contenido.json"
    chmod 640 "$SITIO/contenido.json"
  fi
  ok "media/ y contenido.json: escribibles solo por $USUARIO_FTP"
fi

ls -la "$SITIO"
