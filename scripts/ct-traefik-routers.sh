#!/usr/bin/env bash
set -u
echo "=== ROUTERS ct-* dans dynamic.yml (actuel) ==="
grep -nE '^\s+(ct-[a-z0-9-]+|sopecam-promote):|rule:|entryPoints:|service:' /opt/traefik/dynamic.yml | grep -B1 -A3 'ct-\|sopecam' | head -60
echo
echo "=== ROUTERS ct-* dans dynamic.yml.bak (Jul 14) ==="
grep -nE '^\s+(ct-[a-z0-9-]+|sopecam-promote):|rule:|entryPoints:|service:' /opt/traefik/dynamic.yml.bak | grep -B1 -A3 'ct-\|sopecam' | head -60
