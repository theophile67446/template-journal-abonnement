#!/usr/bin/env bash
# Build de l'image patnuc-back
set -euo pipefail
cd /opt/patnuc-back
echo "### Build patnuc-back -> ghcr.io/theophile67446/patnuc-back:latest"
docker build -t ghcr.io/theophile67446/patnuc-back:latest .
echo "### BUILD OK"
docker images --format '{{.Repository}}:{{.Tag}} {{.Size}}' | grep -i patnuc
