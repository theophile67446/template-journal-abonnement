#!/usr/bin/env bash
# Demarre le stack CT (sauf admin-journal-numerique : source absente)
set -u
cd /opt/ct
echo "=== docker compose up -d (services dispo) ==="
docker compose -f docker-compose.vps.yml up -d postgres strapi nextjs mysql strapi-journal-numerique next-journal-numerique react-dashboard-journal-numerique 2>&1 | tail -40
echo
echo "=== ps ==="
docker compose -f docker-compose.vps.yml ps
