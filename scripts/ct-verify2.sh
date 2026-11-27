#!/usr/bin/env bash
# Verification approfondie
set -u
echo "=== Contenu kiosque 444 (extrait HTML) ==="
curl -sk https://srv1603650.hstgr.cloud:444/kiosque | grep -oE '<title>[^<]*</title>|Kiosque|Éditions|edition' | head -10
echo
echo "=== Routes connexion ==="
echo -n "443/connexion: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/connexion; echo
echo -n "443/inscription: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/inscription; echo
echo -n "446/connexion: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:446/connexion; echo
echo -n "444 rubrique (politique): "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:444/politique; echo
echo
echo "=== R2 dans les logs Strapi ==="
echo "--- ct-strapi-1 (abonnement) ---"
docker logs ct-strapi-1 2>&1 | grep -iE 'r2|upload' | tail -5
echo "--- ct-strapi-journal-numerique-1 (blog) ---"
docker logs ct-strapi-journal-numerique-1 2>&1 | grep -iE 'r2|upload' | tail -5
echo
echo "=== API Strapi (auth token) ==="
source <(grep -E '^(STRAPI_API_TOKEN|STRAPI_JOURNAL_NUMERIQUE_API_TOKEN)=' /opt/ct/.env)
echo -n "1337 /api/subscription-offers: "; curl -sk -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $STRAPI_API_TOKEN" https://srv1603650.hstgr.cloud:1337/api/subscription-offers; echo
echo -n "1338 /api/articles: "; curl -sk -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $STRAPI_JOURNAL_NUMERIQUE_API_TOKEN" https://srv1603650.hstgr.cloud:1338/api/articles; echo
echo
echo "=== Erreurs dans les logs récents ==="
for c in ct-strapi-1 ct-nextjs-1 ct-strapi-journal-numerique-1 ct-next-journal-numerique-1 ct-react-dashboard-journal-numerique-1; do
  err=$(docker logs --tail=80 "$c" 2>&1 | grep -iE 'error|ECONNREFUSED|unhandled|fatal' | grep -viE 'error' | tail -3)
  if [ -n "$err" ]; then echo "--- $c ---"; echo "$err"; fi
done
echo "(fin vérif)"
