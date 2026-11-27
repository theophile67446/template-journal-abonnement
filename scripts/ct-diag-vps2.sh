#!/usr/bin/env bash
# Diagnostic 2 : trouver source admin-journal-numerique, repos /tmp, auth ghcr
set -u

echo "===== /tmp repos CT ====="
ls -d /tmp/*ct* /tmp/*abonnement* /tmp/*blog* /tmp/front* /tmp/back* /tmp/custom* 2>/dev/null || echo "(aucun dans /tmp)"

echo
echo "===== Tous les sous-dossiers /opt/ct (avec .git ou Dockerfile) ====="
for d in /opt/ct/*/; do
  name=$(basename "$d")
  has_df="non"
  [ -f "$d/Dockerfile" ] && has_df="OUI"
  has_git="non"
  [ -d "$d/.git" ] && has_git="OUI"
  head1=$(head -1 "$d/CONTEXT.md" 2>/dev/null | sed 's/^# //')
  echo "$name | Dockerfile=$has_df | .git=$has_git | $head1"
done

echo
echo "===== Auth docker (registres configurés) ====="
if [ -f /root/.docker/config.json ]; then
  grep -oE '"auths":\{"[^"]+' /root/.docker/config.json 2>/dev/null || echo "auths: (config json present)"
  grep -oE 'https://[a-z0-9.-]+' /root/.docker/config.json 2>/dev/null | sort -u
else
  echo "pas de /root/.docker/config.json"
fi

echo
echo "===== Logs/événements docker récents (pourquoi le stack est down ?) ====="
docker events --since 48h --until 0s 2>/dev/null | grep -iE 'ct-|strapi|nextjs' | tail -30 || echo "(aucun événement CT)"
