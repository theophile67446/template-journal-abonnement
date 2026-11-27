#!/usr/bin/env bash
set -u
PID=3055580

echo "=== delta CPU du process npm ci (10s) ==="
if [ -d "/proc/$PID" ]; then
  t1=$(awk '{print $14+$15}' /proc/$PID/stat 2>/dev/null)
  sleep 10
  t2=$(awk '{print $14+$15}' /proc/$PID/stat 2>/dev/null)
  echo "ticks CPU avant=$t1 apres=$t2 delta=$((t2-t1)) (0 = inactif/attente reseau)"
  echo "state: $(awk '/^State/{print $2,$3}' /proc/$PID/status 2>/dev/null)"
else
  echo "process $PID disparu (npm ci termine ?)"
fi
echo
echo "=== connexions reseau du process npm ci ==="
ss -tnp 2>/dev/null | grep -E "pid=$PID" | head -10 || echo "(aucune socket / ss indisponible)"
echo
echo "=== taille du cache npm / node_modules en construction ==="
du -sh /var/lib/docker/overlay2 2>/dev/null | tail -1
echo
echo "=== log : mtime + taille ==="
stat -c 'size=%s mtime=%y' /var/log/ct-patnuc-build.log
echo
echo "=== nouvelle tentative de lecture du log (tail 8) ==="
tail -8 /var/log/ct-patnuc-build.log
