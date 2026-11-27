#!/usr/bin/env bash
set -u
echo "=== Taille des volumes patnuc ==="
for v in ct_patnuc_postgres_data ct_patnuc_strapi_uploads; do
  size=$(docker run --rm -v "$v":/data alpine sh -c 'du -sh /data 2>/dev/null | cut -f1' 2>/dev/null)
  echo "$v : ${size:-?}"
done
echo
echo "=== Contenu (top niveau) ==="
echo "--- ct_patnuc_postgres_data ---"
docker run --rm -v ct_patnuc_postgres_data:/data alpine sh -c 'ls -la /data 2>/dev/null | head -12' 2>/dev/null
echo "--- ct_patnuc_strapi_uploads ---"
docker run --rm -v ct_patnuc_strapi_uploads:/data alpine sh -c 'ls -la /data 2>/dev/null | head -12' 2>/dev/null
echo
echo "=== Backups contenant patnuc ==="
ls -la /opt/ct/backups/ 2>/dev/null
find /opt /root -maxdepth 3 -iname '*patnuc*' 2>/dev/null | head -10 || echo "(aucun fichier patnuc)"
echo
echo "=== Mentions patnuc dans les backups compose ==="
grep -l -i patnuc /opt/ct/docker-compose.yml.bak* 2>/dev/null | head -10 || echo "(aucun backup compose ne mentionne patnuc)"
echo
echo "=== Bases de donnees actuelles (postgres/mysql) ==="
docker exec ct-postgres-1 psql -U "$(grep '^POSTGRES_USER=' /opt/ct/.env | cut -d= -f2)" -l 2>/dev/null | head -15 || echo "(postgres: inaccessible)"
echo
docker exec ct-mysql-1 mysql -uroot -p"$(grep '^MYSQL_ROOT_PASSWORD=' /opt/ct/.env | cut -d= -f2)" -e 'SHOW DATABASES;' 2>/dev/null || echo "(mysql: inaccessible)"
