#!/usr/bin/env bash
# Build + demarrage du stack CT sur le VPS
# Depuis /opt/ct. Construit les images locales et les tagge aux noms du compose.
set -euo pipefail
cd /opt/ct

echo "### [1/5] back-abonnement-ct:local (back-abonnement-build)"
docker build -t back-abonnement-ct:local /opt/ct/back-abonnement-build
echo "OK"

echo "### [2/5] nextjs-abonnement:latest (abonnement-src)"
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t nextjs-abonnement:latest /opt/ct/abonnement-src
echo "OK"

echo "### [3/5] ghcr.io/theophile67446/back-blog-ct:latest (back-ct-build)"
docker build -t ghcr.io/theophile67446/back-blog-ct:latest /opt/ct/back-ct-build
echo "OK"

echo "### [4/5] nextjs-ct:latest (front-ct-src)"
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t nextjs-ct:latest /opt/ct/front-ct-src
echo "OK"

echo "### [5/5] custom-back-ct:latest (custom-back-ct-src)"
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t custom-back-ct:latest /opt/ct/custom-back-ct-src
echo "OK"

echo "=== TOUTES LES IMAGES BUILDEES ==="
docker images | grep -E "back-abonnement-ct|nextjs-abonnement|back-blog-ct|nextjs-ct|custom-back-ct"
