#!/usr/bin/env bash
set -u
echo "=== Tests de ports via traefik ==="
echo -n "443 /offre-sopecam: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/offre-sopecam; echo
echo -n "445 (admin-journal-numerique -> react-dashboard-journal-numerique): "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:445/; echo
echo -n "445/connexion: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:445/connexion; echo
echo -n "446 root: "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:446/; echo
echo
echo "=== Accès direct au container nextjs (bypass traefik) ==="
echo -n "nextjs /connexion: "; docker exec ct-nextjs-1 wget -qO- -T 5 http://localhost:3000/connexion 2>/dev/null | head -c 60 | tr '\n' ' '; echo
echo -n "nextjs / (status): "; docker exec ct-nextjs-1 sh -c 'wget -q -S -O /dev/null http://localhost:3000/ 2>&1 | grep HTTP' 2>/dev/null; echo
echo
echo "=== Accès direct au container react-dashboard-journal-numerique (bypass traefik) ==="
docker exec ct-react-dashboard-journal-numerique-1 sh -c 'wget -q -S -O /dev/null http://localhost:3000/ 2>&1 | grep HTTP' 2>/dev/null; echo
echo
echo "=== Ports exposés par traefik (conteneur) ==="
docker port traefik 2>/dev/null | sort
