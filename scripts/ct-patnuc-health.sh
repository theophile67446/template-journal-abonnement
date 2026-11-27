#!/usr/bin/env bash
set -u
echo "=== Healthcheck defini ==="
docker inspect ct-strapi-patnuc-1 --format '{{json .Config.Healthcheck}}' 2>/dev/null
echo
echo "=== Derniers resultats du healthcheck ==="
docker inspect ct-strapi-patnuc-1 --format '{{json .State.Health}}' 2>/dev/null | head -c 800
echo
echo
echo "=== Test manuel du healthcheck DANS le conteneur ==="
docker exec ct-strapi-patnuc-1 wget --no-verbose --tries=1 --spider http://localhost:8080/api/health 2>&1 | head -5
echo "exit: $?"
echo
echo "=== curl interne ==="
docker exec ct-strapi-patnuc-1 sh -c 'wget -qO- http://localhost:8080/api/health 2>&1 | head -c 200' 2>&1
echo
echo "=== Variables R2 / DB dans le conteneur ==="
docker exec ct-strapi-patnuc-1 sh -c 'env | grep -E "R2_|DATABASE_|PUBLIC_URL|PORT" | sed -E "s/(SECRET|PASSWORD)=.*/\1=***/"' 2>&1
echo
echo "=== Reponse /api/articles (URL encodee) ==="
curl -sk "https://srv1603650.hstgr.cloud:1339/api/articles?pagination%5BpageSize%5D=1" 2>/dev/null | head -c 300
echo
