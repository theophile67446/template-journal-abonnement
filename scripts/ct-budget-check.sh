#!/usr/bin/env bash
set -u
echo "=== conteneurs budget (ps -a) ==="
docker ps -a --format '{{.Names}}\t{{.Status}}\t{{.Image}}' | grep -i budget || echo "(aucun conteneur budget)"
echo
echo "=== projets compose budget ==="
docker compose ls -a 2>/dev/null | grep -i budget || echo "(aucun projet compose budget)"
echo
echo "=== dossiers budget ==="
ls -d /opt/*budget* /root/*budget* /var/www/*budget* 2>/dev/null || echo "(aucun dossier budget trouve)"
echo
echo "=== routeurs/services budgetpro dans traefik ==="
grep -nE 'budget' /opt/traefik/dynamic.yml || echo "(aucune mention budget dans dynamic.yml)"
echo
echo "=== test HTTPS budgetpro.tech ==="
curl -sk -o /dev/null -w 'budgetpro.tech/ : %{http_code}\n' https://budgetpro.tech/ 2>&1
curl -sk -o /dev/null -w 'budgetpro.tech/api : %{http_code}\n' https://budgetpro.tech/api 2>&1
