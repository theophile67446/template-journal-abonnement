#!/usr/bin/env bash
set -u
echo "=== /opt/budget ==="
ls -la /opt/budget 2>/dev/null | head -25
echo
echo "=== /opt/budget-api ==="
ls -la /opt/budget-api 2>/dev/null | head -25
echo
echo "=== compose files budget ==="
find /opt/budget /opt/budget-api -maxdepth 2 -name 'docker-compose*.yml' -o -maxdepth 2 -name 'docker-compose*.yaml' 2>/dev/null
echo
echo "=== images budget ==="
docker images --format '{{.Repository}}:{{.Tag}}' | grep -i budget || echo "(aucune image budget)"
echo
echo "=== volumes budget ==="
docker volume ls | grep -i budget
