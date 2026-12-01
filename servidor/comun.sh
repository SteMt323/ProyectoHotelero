# Funciones compartidas por los scripts del servidor. No se ejecuta solo.

SITIO=/var/www/bruma          # Carpeta que publica Apache
GRUPO_WEB=hotelweb            # Grupo compartido entre Apache (www-data) y el usuario FTP
USUARIO_FTP=ftphotel          # Usuario FTP restringido
CERT=/etc/ssl/certs/bruma.crt
LLAVE=/etc/ssl/private/bruma.key

# Backend (API en Go + PostgreSQL)
API_REPO=https://github.com/sea2horses/hotel-api.git
API_DIR=/opt/hotel-api                 # Binario compilado y código fuente
API_USUARIO=hotelapi                   # Usuario de sistema sin login que ejecuta la API
API_ENV=/etc/hotel-api/hotel-api.env   # Variables secretas (clave de BD, token admin)
API_PUERTO=8080
BD_NOMBRE=hotel
BD_USUARIO=hotel

DIR_SCRIPTS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIR_REPO="$(dirname "$DIR_SCRIPTS")"

titulo() { printf '\n\033[1;36m==== %s ====\033[0m\n' "$*"; }
ok()     { printf '\033[1;32m[OK]\033[0m %s\n' "$*"; }
aviso()  { printf '\033[1;33m[AVISO]\033[0m %s\n' "$*"; }
error()  { printf '\033[1;31m[ERROR]\033[0m %s\n' "$*" >&2; exit 1; }

requiere_root() {
  [[ $EUID -eq 0 ]] || error "Ejecuta este script con sudo, por ejemplo: sudo bash $0"
}

ip_servidor() {
  hostname -I | awk '{print $1}'
}
