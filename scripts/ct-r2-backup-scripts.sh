#!/usr/bin/env bash
set -u
echo "########## /etc/cron.d/budgetpro-backup ##########"
cat /etc/cron.d/budgetpro-backup 2>/dev/null
echo
echo "########## /opt/budget-api/scripts/backup-postgres.sh ##########"
cat /opt/budget-api/scripts/backup-postgres.sh 2>/dev/null | head -80
echo
echo "########## /opt/patnuc-back/scripts/backup-database.sh ##########"
cat /opt/patnuc-back/scripts/backup-database.sh 2>/dev/null | head -60
echo
echo "########## /opt/pocketbase/backup.sh ##########"
cat /opt/pocketbase/backup.sh 2>/dev/null | head -40
echo
echo "########## Scripts qui utilisent R2 (recherche) ##########"
grep -rl -E 'R2_|r2\.cloudflare|endpoint-url|R2_ENDPOINT' /opt --include='*.sh' --exclude-dir=node_modules 2>/dev/null | head -20
echo
echo "########## Variables R2 dans les autres .env ##########"
for f in /opt/budget-api/.env /opt/patnuc-back/.env /opt/pocketbase/.env; do
  [ -f "$f" ] && { echo "--- $f ---"; grep -E 'R2|BACKUP|BACKUP_' "$f" 2>/dev/null | sed -E 's/(SECRET|KEY|PASSWORD|TOKEN)=.*/\1=***/'; }
done
echo
echo "########## Cron complet root ##########"
crontab -l 2>/dev/null
echo "--- cron.d ---"
for f in /etc/cron.d/*; do echo "== $f =="; cat "$f"; done 2>/dev/null | head -40
