#!/usr/bin/env bash
set -u
echo "########## 1. VARIABLES R2 DANS /opt/ct/.env ##########"
grep -E '^R2_' /opt/ct/.env 2>/dev/null || echo "(aucune variable R2_ dans /opt/ct/.env)"
echo

echo "########## 2. SCRIPTS DE SAUVEGARDE ##########"
find /opt /root /usr/local -maxdepth 4 -iname '*backup*' -type f 2>/dev/null | grep -vE 'node_modules|/opt/ct/backups/' | head -20
echo "--- /opt/ct/scripts ---"
ls -la /opt/ct/scripts/ 2>/dev/null || echo "(pas de dossier /opt/ct/scripts)"
echo

echo "########## 3. CRONTAB ##########"
crontab -l 2>/dev/null || echo "(aucune crontab root)"
echo "--- cron.d / etc ---"
ls -la /etc/cron.d/ 2>/dev/null | head
grep -rl 'backup' /etc/cron.d/ /etc/cron.daily/ 2>/dev/null | head
echo

echo "########## 4. AWS CLI ##########"
which aws 2>/dev/null && aws --version 2>&1 | head -1 || echo "(aws cli non installe)"
echo "--- ~/.aws ---"
ls -la /root/.aws/ 2>/dev/null || echo "(pas de /root/.aws)"
echo "--- ~/.aws/config ---"
cat /root/.aws/config 2>/dev/null || echo "(pas de config)"
echo "--- ~/.aws/credentials (cles masquees) ---"
sed -E 's/(aws_secret_access_key *= *).*/\1***MASQUE***/' /root/.aws/credentials 2>/dev/null || echo "(pas de credentials)"
echo

echo "########## 5. LOGS DE SAUVEGARDE ##########"
ls -la /var/log/ct-backup.log 2>/dev/null && tail -20 /var/log/ct-backup.log 2>/dev/null || echo "(pas de /var/log/ct-backup.log)"
echo

echo "########## 6. DOSSIER BACKUPS LOCAL ##########"
ls -lah /opt/ct/backups/ 2>/dev/null | head -15 || echo "(vide/absent)"
