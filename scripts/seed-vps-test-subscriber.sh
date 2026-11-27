#!/bin/bash
# Crée l'abonné de test E2E (jp.kamga@gmail.com) sur Strapi abonnement prod si absent
set -euo pipefail

ENV_FILE="/opt/ct/.env"
TOKEN="$(grep '^STRAPI_API_TOKEN=' "$ENV_FILE" | cut -d= -f2- | tr -d '\r')"
STRAPI="http://strapi-abonnement-numerique:1337"
EMAIL="jp.kamga@gmail.com"

if [ -z "$TOKEN" ]; then
  echo "ERREUR: STRAPI_API_TOKEN absent dans $ENV_FILE"
  exit 1
fi

existing="$(docker exec ct-strapi-1 wget -qO- \
  --header="Authorization: Bearer $TOKEN" \
  "$STRAPI/api/subscribers?filters[email][\$eqi]=$EMAIL&pagination[pageSize]=1" 2>/dev/null || true)"

if echo "$existing" | grep -q '"documentId"'; then
  echo "Abonné $EMAIL déjà présent"
  exit 0
fi

# bcrypt hash for User123! (cost 12) — généré une fois, mot de passe connu pour E2E
HASH='$2b$12$oS25faUBb9dPDfmEezPTSO45N1KzLMDf2sQTIzrXYxEQrAKWaAZ7W'

payload=$(cat <<EOF
{
  "data": {
    "name": "Jean-Pierre Kamga",
    "email": "$EMAIL",
    "category": "personnel",
    "accountStatus": "actif",
    "subscription": "12 mois",
    "expiry": "15/09/2026",
    "phone": "+237 699 123 456",
    "password": "$HASH",
    "isActive": true
  }
}
EOF
)

res="$(docker exec ct-strapi-1 wget -qO- \
  --header="Authorization: Bearer $TOKEN" \
  --header="Content-Type: application/json" \
  --post-data="$payload" \
  "$STRAPI/api/subscribers" 2>&1 || true)"

if echo "$res" | grep -q '"documentId"'; then
  echo "Abonné $EMAIL créé"
else
  echo "Échec création abonné:"
  echo "$res" | head -c 500
  exit 1
fi
