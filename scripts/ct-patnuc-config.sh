#!/usr/bin/env bash
set -u
cd /opt/patnuc-back
echo "=== config/plugins.ts ==="
cat config/plugins.ts 2>/dev/null | head -60
echo
echo "=== env vars utilisees par le code (grep env() dans config/) ==="
grep -rhoE "env\(['\"][A-Z0-9_]+" config/ 2>/dev/null | sed "s/env(['\"]//" | sort -u
echo
echo "=== .env.security (noms de vars) ==="
grep -oE '^[A-Z_]+=' .env.security 2>/dev/null | sort -u
echo
echo "=== Test connexion MySQL avec les identifiants patnuc ==="
PU=$(grep '^PATNUC_MYSQL_USER=' /opt/ct/.env | cut -d= -f2-)
PP=$(grep '^PATNUC_MYSQL_PASSWORD=' /opt/ct/.env | cut -d= -f2-)
PD=$(grep '^PATNUC_MYSQL_DATABASE=' /opt/ct/.env | cut -d= -f2-)
echo "user=$PU db=$PD"
docker exec ct-mysql-1 mysql -u"$PU" -p"$PP" -e "SELECT COUNT(*) AS articles FROM $PD.articles;" 2>&1 | head -5
echo
echo "=== R2 vars dans /opt/ct/.env ==="
grep -iE '^R2_' /opt/ct/.env | sed -E 's/(SECRET|KEY_ID)=.*/\1=***/' | head
