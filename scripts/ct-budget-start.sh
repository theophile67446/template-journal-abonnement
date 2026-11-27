#!/usr/bin/env bash
# Demarre budgetpro (front + api)
set -u
echo "=== [1/2] front /opt/budget ==="
cd /opt/budget && docker compose up -d --build 2>&1 | tail -20
echo "FRONT_DONE"
echo "=== [2/2] api /opt/budget-api ==="
cd /opt/budget-api && docker compose up -d --build 2>&1 | tail -20
echo "API_DONE"
echo "=== ps ==="
docker ps --format '{{.Names}}\t{{.Status}}' | grep -i budget || echo "(aucun)"
