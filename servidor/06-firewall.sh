#!/usr/bin/env bash
# PARTE 6. Firewall UFW: solo se abren SSH, HTTP, HTTPS y FTP (control y pasivos).
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root

titulo "Reglas del firewall"
DEBIAN_FRONTEND=noninteractive apt-get install -y ufw
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP (redirige a HTTPS)'
ufw allow 443/tcp comment 'HTTPS'
ufw allow 20:21/tcp comment 'FTP'
ufw allow 40000:40100/tcp comment 'FTP pasivo'
ufw --force enable
ufw status verbose
ok "Firewall activo"
