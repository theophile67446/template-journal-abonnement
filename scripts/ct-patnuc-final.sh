#!/usr/bin/env bash
set -u
echo "=== Conteneurs (sante) ==="
docker ps --format '{{.Names}}\t{{.Status}}' | grep -E 'patnuc|mysql|strapi|nextjs|traefik|budget'
echo
echo "=== API patnuc : nombre d'articles ==="
curl -sk "https://srv1603650.hstgr.cloud:1339/api/articles?pagination[pageSize]=1" 2>/dev/null | head -c 400
echo
echo
echo "=== API patnuc : health ==="
curl -sk -o /dev/null -w 'health: %{http_code}\n' https://srv1603650.hstgr.cloud:1339/api/health
echo
echo "=== Logs patnuc (erreurs eventuelles) ==="
docker logs --tail=40 ct-strapi-patnuc-1 2>&1 | grep -iE 'error|fatal|unhandled|ready|listening|started' | tail -8
echo
echo "=== R2 upload patnuc (config) ==="
docker logs ct-strapi-patnuc-1 2>&1 | grep -iE 'r2|upload' | tail -3
echo
echo "=== Ressources ==="
free -h | head -2
df -h / | tail -1
