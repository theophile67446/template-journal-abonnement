#!/usr/bin/env bash
set -u
if pgrep -f 'ct-budget-start.sh' >/dev/null 2>&1; then
  echo "STATUT: EN COURS"
else
  echo "STATUT: TERMINE"
fi
echo "=== progression ==="
grep -E 'FRONT_DONE|API_DONE|^===|Container budget|Started|Error|error' /var/log/ct-budget.log 2>/dev/null | tail -20
echo "=== fin du log ==="
tail -12 /var/log/ct-budget.log 2>/dev/null
echo "=== conteneurs budget ==="
docker ps --format '{{.Names}}\t{{.Status}}' | grep -i budget || echo "(aucun)"
