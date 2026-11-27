#!/usr/bin/env bash
set -u
echo "=== process build ==="
ps -eo pid,etime,time,pcpu,pmem,args | grep -E '[d]ocker build|[c]t-patnuc-build' | head -5
echo "=== mtime log ==="
stat -c '%y' /var/log/ct-patnuc-build.log
echo "=== date ==="
date -u
echo "=== charge ==="
uptime
echo "=== nb lignes log ==="
wc -l /var/log/ct-patnuc-build.log
echo "=== containers docker en cours de build (runc) ==="
ps -eo pid,etime,args | grep -E '[r]unc' | head -5
