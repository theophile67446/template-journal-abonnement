#!/usr/bin/env bash
set -u
echo "=== PATNUC (:1339) ==="
curl -sk -o /dev/null -w '  1339/        : %{http_code}\n' https://srv1603650.hstgr.cloud:1339/
curl -sk -o /dev/null -w '  1339/admin   : %{http_code}\n' https://srv1603650.hstgr.cloud:1339/admin
curl -sk -o /dev/null -w '  1339/api/articles : %{http_code}\n' https://srv1603650.hstgr.cloud:1339/api/articles
echo -n "  titre admin : "
curl -sk https://srv1603650.hstgr.cloud:1339/admin 2>/dev/null | grep -oE '<title>[^<]*</title>' | head -1
echo
echo "=== NON-REGRESSION des autres sites ==="
curl -sk -o /dev/null -w '  443  abonnement   : %{http_code}\n' https://srv1603650.hstgr.cloud/
curl -sk -o /dev/null -w '  443  /admin       : %{http_code}\n' https://srv1603650.hstgr.cloud/admin
curl -sk -o /dev/null -w '  444  /kiosque     : %{http_code}\n' https://srv1603650.hstgr.cloud:444/kiosque
curl -sk -o /dev/null -w '  445  /connexion   : %{http_code}\n' https://srv1603650.hstgr.cloud:445/connexion
curl -sk -o /dev/null -w '  1337 strapi abo   : %{http_code}\n' https://srv1603650.hstgr.cloud:1337/
curl -sk -o /dev/null -w '  1338 strapi ct    : %{http_code}\n' https://srv1603650.hstgr.cloud:1338/
curl -sk -o /dev/null -w '  budgetpro.tech   : %{http_code}\n' https://budgetpro.tech/
echo
echo "=== Erreurs traefik recentes ==="
docker logs --since 3m traefik 2>&1 | grep -iE 'error|unable' | tail -6 || echo "(aucune)"
