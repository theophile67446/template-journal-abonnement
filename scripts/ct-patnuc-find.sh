#!/usr/bin/env bash
set -u
echo "=== 1. Historique bash : commandes patnuc ==="
grep -i 'patnuc' /root/.bash_history 2>/dev/null | tail -40 || echo "(aucune commande patnuc dans l'historique)"
echo
echo "=== 2. Fichiers nommes *patnuc* (hors /proc,/sys,docker) ==="
find / -maxdepth 5 -iname '*patnuc*' \
  -not -path '/proc/*' -not -path '/sys/*' -not -path '/var/lib/docker/*' \
  -not -path '*/node_modules/*' 2>/dev/null | head -30 || echo "(aucun)"
echo
echo "=== 3. Backups compose dans /opt/ct ==="
ls -1 /opt/ct/docker-compose* 2>/dev/null
echo
echo "--- quel backup mentionne patnuc ? ---"
for f in /opt/ct/docker-compose*; do
  [ -f "$f" ] || continue
  if grep -qi patnuc "$f" 2>/dev/null; then echo "OUI: $f"; fi
done
echo "(fin)"
echo
echo "=== 4. Mentions patnuc dans /opt (fichiers texte, hors node_modules) ==="
timeout 60 grep -rIl -i patnuc /opt --exclude-dir=node_modules --exclude-dir=.git 2>/dev/null | head -20 || echo "(aucune / timeout)"
echo
echo "=== 5. Repos git dans /opt et /root ==="
find /opt /root /var/www -maxdepth 3 -name '.git' -type d 2>/dev/null | head -20
echo
echo "=== 6. /tmp (contenu) ==="
ls -la /tmp 2>/dev/null | head -30
