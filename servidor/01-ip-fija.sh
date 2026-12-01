#!/usr/bin/env bash
# PARTE 1. Configura una dirección IP fija con netplan.
#
# Uso:
#   sudo bash 01-ip-fija.sh                      (usa la red actual y termina en .50)
#   sudo bash 01-ip-fija.sh 192.168.80.50/24 192.168.80.2
#
# En la red NAT de VMware el DHCP reparte de .128 a .254 y la puerta de enlace es .2,
# por eso la dirección fija por defecto es .50: queda fuera del rango del DHCP.
set -euo pipefail
source "$(dirname "$0")/comun.sh"
requiere_root

titulo "Datos actuales de la red"
INTERFAZ=$(ip -o -4 route show default | awk '{print $5; exit}')
[[ -n "$INTERFAZ" ]] || error "No hay ruta por defecto. Revisa que la VM tenga el adaptador de red conectado (VM > Settings > Network Adapter > NAT)."
GW_ACTUAL=$(ip -o -4 route show default | awk '{print $3; exit}')
CIDR_ACTUAL=$(ip -o -4 addr show dev "$INTERFAZ" | awk '{print $4; exit}')
PREFIJO=${CIDR_ACTUAL#*/}
RED=$(echo "${CIDR_ACTUAL%/*}" | cut -d. -f1-3)

IP_NUEVA=${1:-$RED.50/$PREFIJO}
[[ "$IP_NUEVA" == */* ]] || IP_NUEVA="$IP_NUEVA/24"
GW=${2:-$GW_ACTUAL}

echo "Interfaz:            $INTERFAZ"
echo "IP actual (DHCP):    $CIDR_ACTUAL"
echo "Puerta de enlace:    $GW"
echo "IP fija que se pone: $IP_NUEVA"

titulo "Respaldando la configuración anterior de netplan"
RESP=/root/respaldo-netplan-$(date +%Y%m%d-%H%M%S)
mkdir -p "$RESP"
shopt -s nullglob
for f in /etc/netplan/*.yaml; do
  mv "$f" "$RESP/"
  echo "Movido $f a $RESP/"
done

# cloud-init vuelve a escribir la red con DHCP en cada arranque si no se desactiva.
if [[ -d /etc/cloud/cloud.cfg.d ]]; then
  echo "network: {config: disabled}" > /etc/cloud/cloud.cfg.d/99-disable-network-config.cfg
  ok "cloud-init ya no sobrescribirá la red"
fi

titulo "Escribiendo /etc/netplan/01-ip-fija.yaml"
cat > /etc/netplan/01-ip-fija.yaml <<EOF
network:
  version: 2
  renderer: networkd
  ethernets:
    $INTERFAZ:
      dhcp4: false
      addresses:
        - $IP_NUEVA
      routes:
        - to: default
          via: $GW
      nameservers:
        addresses: [$GW, 8.8.8.8, 1.1.1.1]
EOF
chmod 600 /etc/netplan/01-ip-fija.yaml
cat /etc/netplan/01-ip-fija.yaml

netplan generate || error "El archivo de netplan tiene un error. Los originales están en $RESP"
netplan apply
sleep 3

titulo "Comprobación"
ip -4 addr show dev "$INTERFAZ" | grep inet
ip route | grep default
if ping -c 2 -W 2 8.8.8.8 >/dev/null 2>&1; then ok "Hay salida a Internet"; else aviso "No responde 8.8.8.8, revisa la puerta de enlace"; fi
if ping -c 2 -W 2 archive.ubuntu.com >/dev/null 2>&1; then ok "El DNS resuelve nombres"; else aviso "No se resuelven nombres, revisa los DNS"; fi
ok "IP fija configurada: ${IP_NUEVA%/*}. Anótala, la usarás desde el equipo cliente."
