#!/usr/bin/env bash
# Verification du stack CT apres demarrage
set -u
cd /opt/ct
echo "=== docker compose ps ==="
docker compose -f docker-compose.vps.yml ps
echo
echo "=== conteneurs CT ==="
docker ps --format '{{.Names}}\t{{.Status}}' | grep -E '^ct-' || echo "(aucun conteneur ct-)"
echo
echo "=== Tests HTTP (depuis le VPS, via traefik) ==="
echo -n "443 (abonnement): "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/ ; echo
echo -n "443 /kiosque: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/kiosque ; echo
echo -n "444 (front blog): "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:444/ ; echo
echo -n "444 /kiosque: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:444/kiosque ; echo
echo -n "446 (react-dashboard-journal-numerique): "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:446/ ; echo
echo -n "1337 (strapi abonnement): "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:1337/ ; echo
echo -n "1338 (strapi blog): "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:1338/ ; echo
echo
echo "=== Logs erreurs rapides ==="
for c in ct-strapi-1 ct-nextjs-1 ct-strapi-journal-numerique-1 ct-next-journal-numerique-1 ct-react-dashboard-journal-numerique-1; do
  echo "--- $c ---"
  docker logs --tail=15 "$c" 2>&1 | grep -iE 'error|listening|ready|started|failed' | tail -5 || echo "(pas de logs)"
done
