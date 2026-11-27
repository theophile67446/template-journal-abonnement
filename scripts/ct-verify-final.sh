#!/usr/bin/env bash
# Verification finale globale
set -u
echo "=== Contenu 443/admin (extrait) ==="
curl -sk https://srv1603650.hstgr.cloud/admin | grep -oE '<title>[^<]*</title>|Admin|Tableau de bord|Campagnes|Abonnements' | head -8
echo
echo "=== Contenu 443/ (extrait) ==="
curl -sk https://srv1603650.hstgr.cloud/ | grep -oE '<title>[^<]*</title>|Connexion|Abonné|Espace' | head -5
echo
echo "=== Traefik : erreurs recentes ? ==="
docker logs --tail=40 traefik 2>&1 | grep -iE 'error|unable|failed|refused' | tail -8 || echo "(aucune erreur traefik)"
echo
echo "=== Docker compose ps ==="
cd /opt/ct && docker compose -f docker-compose.vps.yml ps
echo
echo "=== Ressources ==="
free -h | head -2
df -h / | tail -1
