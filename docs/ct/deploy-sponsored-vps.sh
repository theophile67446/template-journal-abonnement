#!/bin/bash
# =============================================================================
# CT-DOC-SPONSOR-001 — Déploiement VPS articles sponsorisés
# Serveur : srv1603650.hstgr.cloud
# Répertoire Docker : /opt/ct
#
# IMPORTANT : Ce script ne touche QUE les 3 services CT (strapi-journal-numerique/next-journal-numerique/
# react-dashboard-journal-numerique). Les autres projets (next-abonnement-numerique, strapi-abonnement-numerique, admin-journal-numerique,
# nginx, mysql, postgres) ne sont PAS redémarrés.
#
# Ordre d'exécution :
#   1. strapi-journal-numerique (Strapi) — migrations Strapi auto au démarrage
#   2. next-journal-numerique (Next.js public) — dépend de strapi-journal-numerique
#   3. react-dashboard-journal-numerique (admin) — dépend de strapi-journal-numerique
#   4. nginx reload — pour pointer sur les nouveaux containers
#
# CONTRAINTE : activer SPONSORED_LIFECYCLE_CRON_ENABLED=true uniquement
# après avoir vérifié que les campagnes de test sont en statut correct.
# =============================================================================

set -e  # Arrêt en cas d'erreur

echo "========================================"
echo " CT Sponsored — Déploiement VPS"
echo " $(date)"
echo "========================================"

# ----------------------------------------------------------------------------
# ÉTAPE 1 — Ajouter les variables feature flag dans /opt/ct/.env
# (si pas déjà présentes)
# ----------------------------------------------------------------------------
echo ""
echo "--- [1/7] Vérification des feature flags dans /opt/ct/.env ---"

ENV_FILE="/opt/ct/.env"

add_env_if_missing() {
  local KEY="$1"
  local VALUE="$2"
  if grep -q "^${KEY}=" "$ENV_FILE" 2>/dev/null; then
    echo "  ✓ ${KEY} déjà présent"
  else
    echo "${KEY}=${VALUE}" >> "$ENV_FILE"
    echo "  + ${KEY}=${VALUE} ajouté"
  fi
}

add_env_if_missing "SPONSORED_ARTICLES_ENABLED" "true"
add_env_if_missing "NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED" "true"
add_env_if_missing "SPONSORED_EXPORT_MAX_ROWS" "10000"

# LIFECYCLE CRON : désactivé par défaut — activer manuellement après validation
# des campagnes de test
add_env_if_missing "SPONSORED_LIFECYCLE_CRON_ENABLED" "false"

echo "  ℹ SPONSORED_LIFECYCLE_CRON_ENABLED=false (à activer manuellement après vérif)"

# ----------------------------------------------------------------------------
# ÉTAPE 2 — Mettre à jour et rebuild strapi-journal-numerique (Strapi)
# ----------------------------------------------------------------------------
echo ""
echo "--- [2/7] Update + rebuild strapi-journal-numerique (Strapi) ---"

cd /tmp/strapi-journal-numerique && git pull

docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .

# Redémarrer uniquement strapi-journal-numerique (--no-deps = sans toucher les autres)
cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique

echo "  ✓ strapi-journal-numerique redémarré"
echo "  ℹ Attente 15s pour que Strapi démarre et applique les migrations..."
sleep 15

# Vérification rapide
if docker compose ps strapi-journal-numerique | grep -q "Up"; then
  echo "  ✓ strapi-journal-numerique est UP"
else
  echo "  ✗ ERREUR : strapi-journal-numerique ne démarre pas — vérifier les logs :"
  echo "    docker compose logs --tail=50 strapi-journal-numerique"
  exit 1
fi

# ----------------------------------------------------------------------------
# ÉTAPE 3 — Rebuild next-journal-numerique (Next.js public)
# ----------------------------------------------------------------------------
echo ""
echo "--- [3/7] Update + rebuild next-journal-numerique ---"

cd /tmp/next-journal-numerique && git pull

docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

cd /opt/ct
docker compose up -d --no-deps next-journal-numerique

echo "  ✓ next-journal-numerique redémarré"

# ----------------------------------------------------------------------------
# ÉTAPE 4 — Rebuild react-dashboard-journal-numerique (admin interface)
# ----------------------------------------------------------------------------
echo ""
echo "--- [4/7] Update + rebuild react-dashboard-journal-numerique ---"

cd /tmp/react-dashboard-journal-numerique && git pull

docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/react-dashboard-journal-numerique:latest .

cd /opt/ct
docker compose up -d --no-deps --force-recreate react-dashboard-journal-numerique

echo "  ✓ react-dashboard-journal-numerique redémarré"

# ----------------------------------------------------------------------------
# ÉTAPE 5 — Reload nginx (pointe vers les nouveaux containers)
# ----------------------------------------------------------------------------
echo ""
echo "--- [5/7] Reload nginx ---"

cd /opt/ct
docker compose restart nginx

echo "  ✓ nginx rechargé"

# ----------------------------------------------------------------------------
# ÉTAPE 6 — Nettoyage images Docker
# ----------------------------------------------------------------------------
echo ""
echo "--- [6/7] Nettoyage images Docker ---"

docker image prune -f

echo "  ✓ Images obsolètes supprimées"

# ----------------------------------------------------------------------------
# ÉTAPE 7 — Vérifications
# ----------------------------------------------------------------------------
echo ""
echo "--- [7/7] Vérifications ---"

echo ""
echo "État des services CT :"
docker compose -f /opt/ct/docker-compose.yml ps strapi-journal-numerique next-journal-numerique react-dashboard-journal-numerique

echo ""
echo "Test HTTPS react-dashboard-journal-numerique (port 446) :"
curl -s -o /dev/null -w "  HTTP %{http_code} — https://srv1603650.hstgr.cloud:446\n" \
  -k --max-time 10 https://srv1603650.hstgr.cloud:446 || echo "  ✗ Timeout ou erreur réseau"

echo ""
echo "Test HTTPS next-journal-numerique (port 444) :"
curl -s -o /dev/null -w "  HTTP %{http_code} — https://srv1603650.hstgr.cloud:444\n" \
  -k --max-time 10 https://srv1603650.hstgr.cloud:444 || echo "  ✗ Timeout ou erreur réseau"

echo ""
echo "Test Strapi (port 1338) :"
curl -s -o /dev/null -w "  HTTP %{http_code} — https://srv1603650.hstgr.cloud:1338/api/sponsored-campaigns\n" \
  -k --max-time 10 https://srv1603650.hstgr.cloud:1338/api/sponsored-campaigns || echo "  ✗ Timeout ou erreur réseau"

# ----------------------------------------------------------------------------
# RÉSUMÉ
# ----------------------------------------------------------------------------
echo ""
echo "========================================"
echo " DÉPLOIEMENT TERMINÉ"
echo "========================================"
echo ""
echo " URLs :"
echo "   Admin  : https://srv1603650.hstgr.cloud:446/admin/articles-sponsorises"
echo "   Front  : https://srv1603650.hstgr.cloud:444"
echo "   Strapi : https://srv1603650.hstgr.cloud:1338/admin"
echo ""
echo " Étapes post-déploiement (manuelles) :"
echo ""
echo "   1. Ouvrir Strapi Admin → Settings → Users & Permissions → Roles"
echo "      Créer rôles 'regie' et 'redacteur' selon :"
echo "      ct/strapi-journal-numerique/src/config/sponsored-roles-setup.md"
echo ""
echo "   2. Créer une campagne de test en production pour vérifier le wizard"
echo ""
echo "   3. Vérifier les logs Strapi après 1h :"
echo "      docker compose logs --tail=100 strapi-journal-numerique | grep sponsored"
echo ""
echo "   4. SI les campagnes de test sont en statut correct, activer le cron :"
echo "      # Dans /opt/ct/.env :"
echo "      sed -i 's/SPONSORED_LIFECYCLE_CRON_ENABLED=false/SPONSORED_LIFECYCLE_CRON_ENABLED=true/' /opt/ct/.env"
echo "      docker compose up -d --no-deps strapi-journal-numerique"
echo ""
echo "   5. Vérifier les logs cron lifecycle :"
echo "      docker compose logs --tail=50 strapi-journal-numerique | grep lifecycle"
echo ""
