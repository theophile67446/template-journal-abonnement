#!/usr/bin/env bash
# Statut du build CT
set -u
if pgrep -f 'ct-build-images.sh' >/dev/null 2>&1 || pgrep -f 'docker build' >/dev/null 2>&1; then
  echo "STATUT: EN COURS"
else
  echo "STATUT: TERMINE ou ARRETE"
fi
echo "--- étapes marquées OK ---"
grep -E '^###|^OK$' /var/log/ct-build.log 2>/dev/null | tail -20
echo "--- erreurs éventuelles ---"
grep -iE 'error|failed|ERROR:' /var/log/ct-build.log 2>/dev/null | tail -10 || true
echo "--- fin du log ---"
tail -8 /var/log/ct-build.log 2>/dev/null
echo "--- images construites ---"
docker images --format '{{.Repository}}:{{.Tag}} {{.Size}}' 2>/dev/null | grep -E 'strapi-abonnement-numerique|nextjs-abonnement|strapi-journal-numerique|next-journal-numerique|react-dashboard-journal-numerique' || echo "(aucune encore)"
