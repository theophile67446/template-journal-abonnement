#!/usr/bin/env bash
# Statut detaille du build
set -u
echo "=== date ==="
date -u
echo "=== process build (detail CPU) ==="
ps -eo pid,etime,time,pcpu,pmem,args | grep -E '[d]ocker build|[c]t-build-images|[b]uildkit' | head -10
echo "=== mtime log ==="
stat -c '%y' /var/log/ct-build.log
echo "=== tail 6 ==="
tail -6 /var/log/ct-build.log
echo "=== etapes OK ==="
grep -c '^OK$' /var/log/ct-build.log
echo "=== images ==="
docker images --format '{{.Repository}}:{{.Tag}}' | grep -E 'strapi-abonnement-numerique|nextjs-abonnement|strapi-journal-numerique|next-journal-numerique|react-dashboard-journal-numerique' || echo '(aucune encore)'
