#!/usr/bin/env bash
# Build + demarrage du stack CT sur le VPS
# Depuis /opt/ct. Construit les images locales et les tagge aux noms du compose.
set -euo pipefail
cd /opt/ct

echo "### [1/5] strapi-abonnement-numerique:local (strapi-abonnement-numerique-build)"
docker build -t strapi-abonnement-numerique:local /opt/ct/strapi-abonnement-numerique-build
echo "OK"

echo "### [2/5] nextjs-abonnement:latest (abonnement-src)"
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t nextjs-abonnement:latest /opt/ct/abonnement-src
echo "OK"

echo "### [3/5] ghcr.io/theophile67446/strapi-journal-numerique:latest (strapi-journal-numerique-build)"
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest /opt/ct/strapi-journal-numerique-build
echo "OK"

echo "### [4/5] next-journal-numerique:latest (next-journal-numerique-src)"
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t next-journal-numerique:latest /opt/ct/next-journal-numerique-src
echo "OK"

echo "### [5/5] react-dashboard-journal-numerique:latest (react-dashboard-journal-numerique-src)"
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t react-dashboard-journal-numerique:latest /opt/ct/react-dashboard-journal-numerique-src
echo "OK"

echo "=== TOUTES LES IMAGES BUILDEES ==="
docker images | grep -E "strapi-abonnement-numerique|nextjs-abonnement|strapi-journal-numerique|next-journal-numerique|react-dashboard-journal-numerique"
