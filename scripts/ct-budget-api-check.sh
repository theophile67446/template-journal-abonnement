#!/usr/bin/env bash
set -u
echo "=== status conteneurs ==="
docker ps --format '{{.Names}}\t{{.Status}}' | grep -i budget
echo
echo "=== logs api (15) ==="
docker logs --tail=15 budgetpro-api 2>&1 | tail -15
echo
echo "=== test api interne ==="
docker exec budgetpro-api sh -c 'wget -qO- -T 5 http://localhost:3002/ 2>&1 | head -c 200' 2>/dev/null || echo "(pas de wget ou reponse vide)"
echo
echo "=== port interne api ==="
docker inspect budgetpro-api --format '{{range .NetworkSettings.Networks}}{{.NetworkID}}{{end}}' >/dev/null 2>&1 && echo "networks OK"
docker inspect budgetpro-api --format '{{json .NetworkSettings.Networks}}' 2>/dev/null | head -c 300
echo
