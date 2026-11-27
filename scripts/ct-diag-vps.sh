#!/usr/bin/env bash
# Diagnostic CT stack VPS - evite les problemes de quoting ssh.exe Windows
set -u

echo "===== DOCKERFILES (ARG/FROM/CMD) ====="
for d in nextjs-app front-ct-src custom-back-ct-src back-abonnement-build back-ct-build; do
  echo "--- /opt/ct/$d/Dockerfile ---"
  grep -E '^(ARG|FROM|CMD|ENTRYPOINT|EXPOSE)' "/opt/ct/$d/Dockerfile" 2>/dev/null || echo "(pas de Dockerfile)"
  echo
done

echo "===== DISPO IMAGES GHCR ====="
for img in ghcr.io/theophile67446/back-blog-ct:latest ghcr.io/theophile67446/admin-ct:latest ghcr.io/theophile67446/front-blog-ct:latest ghcr.io/theophile67446/custom-back-ct:latest ghcr.io/theophile67446/back-abonnement-ct:latest ghcr.io/theophile67446/abonnement-cameroun-tribune:latest; do
  if docker image inspect "$img" >/dev/null 2>&1; then
    echo "PRESENTE locale : $img"
  else
    echo "ABSENTE locale : $img (tentative pull dry-run)"
    docker manifest inspect "$img" >/dev/null 2>&1 && echo "  -> DISPONIBLE sur ghcr" || echo "  -> INACCESSIBLE/introuvable sur ghcr"
  fi
done

echo "===== RESEAU traefik-net ====="
docker network inspect traefik-net >/dev/null 2>&1 && echo "traefik-net : OK" || echo "traefik-net : ABSENT"
