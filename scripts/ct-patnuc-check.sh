#!/usr/bin/env bash
set -u
echo "=== conteneurs patnuc (ps -a) ==="
docker ps -a --format '{{.Names}}\t{{.Status}}\t{{.Image}}' | grep -i patnuc || echo "(aucun conteneur patnuc)"
echo
echo "=== projets compose patnuc ==="
docker compose ls -a 2>/dev/null | grep -i patnuc || echo "(aucun projet compose patnuc)"
echo
echo "=== dossiers patnuc ==="
ls -d /opt/*patnuc* /root/*patnuc* /var/www/*patnuc* /home/*/patnuc* 2>/dev/null || echo "(aucun dossier patnuc trouve)"
echo
echo "=== volumes patnuc ==="
docker volume ls | grep -i patnuc || echo "(aucun volume patnuc)"
echo
echo "=== images patnuc ==="
docker images --format '{{.Repository}}:{{.Tag}}' | grep -i patnuc || echo "(aucune image patnuc)"
echo
echo "=== mentions patnuc dans /opt/ct (fichiers) ==="
grep -rIl -i patnuc /opt/ct 2>/dev/null | head -20 || echo "(aucune mention dans /opt/ct)"
echo
echo "=== routeurs/services patnuc dans traefik ==="
grep -niE 'patnuc' /opt/traefik/dynamic.yml 2>/dev/null || echo "(aucune mention patnuc dans dynamic.yml)"
echo
echo "=== mentions patnuc dans /opt/traefik ==="
grep -riIl -i patnuc /opt/traefik 2>/dev/null || echo "(aucune mention dans /opt/traefik)"
