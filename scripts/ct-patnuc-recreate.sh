#!/usr/bin/env bash
set -u
echo "=== Recreation strapi-patnuc (--no-deps) ==="
cd /opt/ct && docker compose -f docker-compose.vps.yml up -d --no-deps --force-recreate strapi-patnuc 2>&1 | tail -8
echo
echo "=== Attente boot + healthcheck (150s) ==="
sleep 150
echo "=== Sante ==="
docker inspect ct-strapi-patnuc-1 --format 'Health={{.State.Health.Status}} FailingStreak={{.State.Health.FailingStreak}}' 2>/dev/null
echo
echo "=== Dernier log healthcheck ==="
docker inspect ct-strapi-patnuc-1 --format '{{json .State.Health.Log}}' 2>/dev/null | tail -c 300
echo
echo
echo "=== Tests 1339 ==="
curl -sk -o /dev/null -w '  /admin      : %{http_code}\n' https://srv1603650.hstgr.cloud:1339/admin
curl -sk -o /dev/null -w '  /api/health : %{http_code}\n' https://srv1603650.hstgr.cloud:1339/api/health
echo
echo "=== Non-regression rapide ==="
curl -sk -o /dev/null -w '  443 abonnement : %{http_code}\n' https://srv1603650.hstgr.cloud/
curl -sk -o /dev/null -w '  444 /kiosque   : %{http_code}\n' https://srv1603650.hstgr.cloud:444/kiosque
curl -sk -o /dev/null -w '  budgetpro      : %{http_code}\n' https://budgetpro.tech/
