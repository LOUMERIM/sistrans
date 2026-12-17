#!/bin/sh
# ---------------------------------------------------------------------
#  Roda no boot do container (via /docker-entrypoint.d do nginx oficial).
#  Descobre o DNS interno da rede e escreve a diretiva "resolver" do nginx,
#  para que o proxy /api resolva o serviço "backend" em tempo de requisição.
#
#    Docker Compose  → nameserver 127.0.0.11 (DNS embutido)
#    Podman Compose  → IP do aardvark-dns (varia)
#
#  Lendo do /etc/resolv.conf do próprio container, funciona nos dois.
# ---------------------------------------------------------------------
set -e

resolver_ip="$(awk '/^nameserver/ { print $2; exit }' /etc/resolv.conf)"
: "${resolver_ip:=127.0.0.11}"

echo "resolver ${resolver_ip} valid=10s ipv6=off;" > /etc/nginx/conf.d/00-resolver.conf
echo "[15-resolver] usando resolver ${resolver_ip}"
