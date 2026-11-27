#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/opt/sopecam-promote"

echo "[deploy] Updating source code..."
if [ ! -d "$PROJECT_DIR" ]; then
  git clone https://github.com/theophile67446/offre-sopecam.git "$PROJECT_DIR"
fi

cd "$PROJECT_DIR"
git fetch origin
git reset --hard origin/main

echo "[deploy] Building Docker image..."
docker compose build --no-cache

echo "[deploy] Restarting services..."
docker compose down
docker compose up -d

echo "[deploy] Cleaning up old images..."
docker image prune -af --filter "until=168h"

echo "[deploy] Done."
