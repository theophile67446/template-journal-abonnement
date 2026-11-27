#!/usr/bin/env bash
set -u
echo "=== Tous les process lies au build (cmdline complete) ==="
for pid in $(ls /proc | grep -E '^[0-9]+$'); do
  if [ -r "/proc/$pid/cmdline" ]; then
    cmd=$(tr '\0' ' ' < /proc/$pid/cmdline 2>/dev/null)
    case "$cmd" in
      *"npm ci"*|*"buildkit"*|*"strapi build"*) echo "$pid: $cmd" | head -c 200; echo ;;
    esac
  fi
done | head -15
echo "(fin process)"
echo
echo "=== etat du process docker build ==="
ps -o pid,stat,etime,time,wchan:20,args -p 3055271 2>/dev/null
echo
echo "=== espace disque ==="
df -h / /var/lib/docker 2>/dev/null | tail -3
echo
echo "=== docker build cache ==="
timeout 30 docker buildx du 2>/dev/null | tail -3
echo
echo "=== derniers events docker ==="
timeout 15 docker events --since 10m --until 0s 2>/dev/null | tail -10
echo "(fin events)"
echo
echo "=== log (tail 5) + taille ==="
stat -c 'size=%s mtime=%y' /var/log/ct-patnuc-build.log
tail -5 /var/log/ct-patnuc-build.log
