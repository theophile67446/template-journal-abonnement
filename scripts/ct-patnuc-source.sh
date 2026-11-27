#!/usr/bin/env bash
set -u
echo "=== 1. Identifiants git stockes (masques) ==="
if [ -f /root/.git-credentials ]; then
  sed -E 's#(https://[^:]+:)[^@]+(@)#\1***\2#' /root/.git-credentials
else
  echo "(pas de /root/.git-credentials)"
fi
echo
echo "=== 2. Test acces repo patnuc-back (public?) ==="
git ls-remote https://github.com/theophile67446/patnuc-back.git HEAD 2>&1 | head -5
echo
echo "=== 3. Test avec credentials si dispo ==="
if [ -f /root/.git-credentials ]; then
  cred=$(cat /root/.git-credentials | head -1)
  url=$(echo "$cred" | sed -E 's#https://([^@]+)@https://#https://\1@#; s#^https://([^:]+):([^@]+)@?([^@]*)https://#https://\1:\2@#')
  # construire l'URL authentifiee proprement
  user=$(echo "$cred" | sed -E 's#https://([^:]+):.*#\1#')
  pass=$(echo "$cred" | sed -E 's#https://[^:]+:([^@]+)@.*#\1#')
  host=$(echo "$cred" | sed -E 's#.*@##')
  echo "host stocke: $host / user: $user"
  git ls-remote "https://${user}:${pass}@github.com/theophile67446/patnuc-back.git" HEAD 2>&1 | head -3
fi
echo
echo "=== 4. User MySQL strapi_patnuc_user existe ? ==="
ROOTPW=$(grep '^MYSQL_ROOT_PASSWORD=' /opt/ct/.env | cut -d= -f2)
docker exec ct-mysql-1 mysql -uroot -p"$ROOTPW" -N -e "SELECT user,host FROM mysql.user WHERE user LIKE '%patnuc%';" 2>/dev/null || echo "(erreur)"
echo
echo "=== 5. Config patnuc dans .env / .env.bak ==="
grep -i 'patnuc' /opt/ct/.env 2>/dev/null | sed -E 's/(PASSWORD|SECRET|SALT|KEYS)=.*/\1=***/'
echo "--- .env.bak-reader ---"
grep -i 'patnuc' /opt/ct/.env.bak-reader-20260616105342 2>/dev/null | sed -E 's/(PASSWORD|SECRET|SALT|KEYS)=.*/\1=***/'
