#!/usr/bin/env bash
set -u
echo "=== Tests HTTPS budgetpro.tech ==="
curl -sk -o /dev/null -w 'budgetpro.tech/ : %{http_code}\n' https://budgetpro.tech/
curl -sk -o /dev/null -w 'budgetpro.tech/www/ : %{http_code}\n' https://www.budgetpro.tech/
curl -sk -o /dev/null -w 'budgetpro.tech/api : %{http_code}\n' https://budgetpro.tech/api
echo -n 'budgetpro.tech/ contenu : '
curl -sk https://budgetpro.tech/ | grep -oE '<title>[^<]*</title>' | head -1
echo
echo "=== Conflits de routeurs traefik ? ==="
docker logs --since 2m traefik 2>&1 | grep -iE 'budget|conflict|duplicate' | tail -8 || echo "(aucun message budget)"
echo
echo "=== Logs API budget ==="
docker logs --tail=15 budgetpro-api 2>&1 | grep -iE 'listen|ready|started|error' | tail -8 || echo "(vide)"
echo
echo "=== Logs front budget ==="
docker logs --tail=8 budget-app 2>&1 | tail -5
