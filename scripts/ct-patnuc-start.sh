#!/usr/bin/env bash
# Demarre patnuc : recree traefik (port 1339) + lance strapi-patnuc
set -u

echo "=== 1. Recreation du conteneur traefik (nouveau port 1339) ==="
cd /opt/traefik && docker compose up -d 2>&1 | tail -8
sleep 5

echo
echo "=== 2. Demarrage de strapi-patnuc ==="
cd /opt/ct && docker compose -f docker-compose.vps.yml up -d strapi-patnuc 2>&1 | tail -15

echo
echo "=== 3. Attente de boot Strapi (45s) ==="
sleep 45

echo "=== 4. Conteneurs ==="
docker ps --format '{{.Names}}\t{{.Status}}' | grep -E 'patnuc|traefik'

echo
echo "=== 5. Logs strapi-patnuc (30 dernieres lignes) ==="
docker logs --tail=30 ct-strapi-patnuc-1 2>&1 | tail -30
