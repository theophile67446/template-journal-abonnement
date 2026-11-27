#!/usr/bin/env bash
set -u
echo "=== patnuc dans les compose/env de /opt/ct (sans node_modules) ==="
grep -rIl -i patnuc /opt/ct --include='*.yml' --include='*.yaml' --include='*.env' --include='.env' --include='env*' --exclude-dir=node_modules 2>/dev/null || echo "(aucun fichier compose/env patnuc)"
echo
echo "=== services patnuc declares dans les compose ==="
for f in /opt/ct/docker-compose.yml /opt/ct/docker-compose.vps.yml /opt/ct/*.backup /opt/ct/*.bak; do
  [ -f "$f" ] || continue
  m=$(grep -i -n 'patnuc' "$f" 2>/dev/null)
  [ -n "$m" ] && { echo "--- $f ---"; echo "$m"; }
done
echo "(fin services)"
echo
echo "=== variables PATNUC dans /opt/ct/.env ==="
grep -i '^PATNUC' /opt/ct/.env 2>/dev/null | sed 's/=.*/=<valeur>/' || echo "(aucune)"
echo
echo "=== volumes patnuc (date creation) ==="
docker volume inspect ct_patnuc_postgres_data --format '{{.Name}} created={{.CreatedAt}}' 2>/dev/null
docker volume inspect ct_patnuc_strapi_uploads --format '{{.Name}} created={{.CreatedAt}}' 2>/dev/null
echo
echo "=== patnuc dans traefik (tous fichiers) ==="
grep -riI -i 'patnuc' /opt/traefik 2>/dev/null | head -15 || echo "(aucune mention)"
echo
echo "=== patnuc ailleurs (dossiers racine, /var/www) ==="
ls -la /opt | grep -i patnuc || echo "(rien dans /opt)"
ls -la /var/www 2>/dev/null | grep -i patnuc || echo "(rien dans /var/www)"
