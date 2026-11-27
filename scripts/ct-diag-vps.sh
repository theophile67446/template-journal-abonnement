#!/usr/bin/env bash
# Diagnostic CT stack VPS - evite les problemes de quoting ssh.exe Windows
set -u

echo "===== DOCKERFILES (ARG/FROM/CMD) ====="
for d in nextjs-app next-journal-numerique-src react-dashboard-journal-numerique-src strapi-abonnement-numerique-build strapi-journal-numerique-build; do
  echo "--- /opt/ct/$d/Dockerfile ---"
  grep -E '^(ARG|FROM|CMD|ENTRYPOINT|EXPOSE)' "/opt/ct/$d/Dockerfile" 2>/dev/null || echo "(pas de Dockerfile)"
  echo
done

echo "===== DISPO IMAGES GHCR ====="
for img in ghcr.io/theophile67446/strapi-journal-numerique:latest ghcr.io/theophile67446/admin-journal-numerique:latest ghcr.io/theophile67446/next-journal-numerique:latest ghcr.io/theophile67446/react-dashboard-journal-numerique:latest ghcr.io/theophile67446/strapi-abonnement-numerique:latest ghcr.io/theophile67446/next-abonnement-numerique:latest; do
  if docker image inspect "$img" >/dev/null 2>&1; then
    echo "PRESENTE locale : $img"
  else
    echo "ABSENTE locale : $img (tentative pull dry-run)"
    docker manifest inspect "$img" >/dev/null 2>&1 && echo "  -> DISPONIBLE sur ghcr" || echo "  -> INACCESSIBLE/introuvable sur ghcr"
  fi
done

echo "===== RESEAU traefik-net ====="
docker network inspect traefik-net >/dev/null 2>&1 && echo "traefik-net : OK" || echo "traefik-net : ABSENT"
