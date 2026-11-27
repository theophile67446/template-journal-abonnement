#!/usr/bin/env bash
set -u
echo "=== statut build patnuc ==="
if pgrep -f ct-patnuc-build.sh >/dev/null 2>&1 || pgrep -f 'docker build -t ghcr.io/theophile67446/patnuc-back' >/dev/null 2>&1; then
  echo "EN COURS"
else
  echo "TERMINE"
fi
echo "=== dernieres lignes ==="
tail -15 /var/log/ct-patnuc-build.log 2>/dev/null
echo "=== erreurs ? ==="
grep -iE 'error|failed|ERROR:' /var/log/ct-patnuc-build.log 2>/dev/null | tail -5 || echo "(aucune)"
echo "=== image ==="
docker images --format '{{.Repository}}:{{.Tag}} {{.Size}}' | grep -i patnuc || echo "(pas encore construite)"
