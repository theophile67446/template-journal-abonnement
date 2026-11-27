#!/usr/bin/env bash
set -u
echo "=== octets du log + mtime (avant) ==="
stat -c 'size=%s mtime=%y' /var/log/ct-patnuc-build.log
sleep 20
echo "=== (apres 20s) ==="
stat -c 'size=%s mtime=%y' /var/log/ct-patnuc-build.log
echo
echo "=== process node/npm dans buildkit ==="
ps -eo pid,etime,pcpu,args | grep -E '[n]pm|[n]ode .*strapi|[s]harp|gyp' | head -8
echo
echo "=== conteneurs buildkit actifs ==="
docker ps --format '{{.Names}} {{.Status}}' | head -3
echo
echo "=== I/O docker ==="
cat /proc/loadavg
