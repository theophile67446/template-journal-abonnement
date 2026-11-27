#!/usr/bin/env bash
set -u
echo "=== Clone du repo patnuc-back ==="
if [ -d /opt/patnuc-back/.git ]; then
  cd /opt/patnuc-back && git pull 2>&1 | tail -5
else
  git clone https://github.com/theophile67446/patnuc-back.git /opt/patnuc-back 2>&1 | tail -8
fi
echo
cd /opt/patnuc-back || exit 1
echo "=== HEAD ==="
git log --oneline -3
echo
echo "=== Fichiers racine ==="
ls -la | head -30
echo
echo "=== Dockerfile ==="
cat Dockerfile 2>/dev/null
echo
echo "=== config/server.ts (port) ==="
cat config/server.ts 2>/dev/null | head -30
echo
echo "=== config/database.ts (client) ==="
grep -nE 'client|mysql|postgres|DATABASE_' config/database.ts 2>/dev/null | head -20
echo
echo "=== .env.example ==="
cat .env.example 2>/dev/null | head -40
