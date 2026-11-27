#!/usr/bin/env bash
set -u
ROOTPW=$(grep '^MYSQL_ROOT_PASSWORD=' /opt/ct/.env | cut -d= -f2)
echo "=== Tables de strapi_patnuc ==="
docker exec ct-mysql-1 mysql -uroot -p"$ROOTPW" -e 'USE strapi_patnuc; SHOW TABLES;' 2>/dev/null | head -40
echo
echo "=== Nombre de tables ==="
docker exec ct-mysql-1 mysql -uroot -p"$ROOTPW" -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='strapi_patnuc';" 2>/dev/null
echo
echo "=== Taille de la base ==="
docker exec ct-mysql-1 mysql -uroot -p"$ROOTPW" -N -e "SELECT ROUND(SUM(data_length+index_length)/1024/1024,2) AS MB FROM information_schema.tables WHERE table_schema='strapi_patnuc';" 2>/dev/null
echo
echo "=== Exemples de donnees (articles/entries) ==="
docker exec ct-mysql-1 mysql -uroot -p"$ROOTPW" -e "SELECT COUNT(*) AS articles FROM strapi_patnuc.articles WHERE published_at IS NOT NULL;" 2>/dev/null || echo "(pas de table articles)"
echo
echo "=== Bases Postgres du volume patnuc (via conteneur temporaire) ==="
docker run --rm -v ct_patnuc_postgres_data:/var/lib/postgresql/data alpine sh -c 'ls /var/lib/postgresql/data/base 2>/dev/null' 2>/dev/null || echo "(impossible de lister)"
