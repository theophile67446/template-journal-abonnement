#!/usr/bin/env bash
# Restaure le routeur traefik :443 -> ct-nextjs pour srv1603650.hstgr.cloud
set -u

P=/opt/traefik/dynamic.yml
TS=$(date +%Y%m%d%H%M%S)

echo "=== Backup ==="
cp "$P" "$P.bak-ctnextjs-$TS" && echo "backup: $P.bak-ctnextjs-$TS"

OLD='rule: "Host(`abonnement-cameroun-tribune.vercel.app`) || Host(`ct.abonnement-cameroun-tribune.vercel.app`)"'
NEW='rule: "Host(`srv1603650.hstgr.cloud`) || Host(`abonnement-cameroun-tribune.vercel.app`) || Host(`ct.abonnement-cameroun-tribune.vercel.app`)"'

if command -v python3 >/dev/null 2>&1; then
  python3 - "$P" "$OLD" "$NEW" <<'PYEOF'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding='utf-8').read()
c = s.count(old)
print(f"occurrences de l'ancienne regle: {c}")
if c != 1:
    print("ABORT: la regle n'est pas unique, aucune modification")
    sys.exit(2)
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
print("regle remplacee avec succes")
PYEOF
else
  echo "python3 absent, fallback sed"
  sed -i "s#$(printf '%s' "$OLD" | sed 's/[&/]/\\&/g')#$(printf '%s' "$NEW" | sed 's/[&/]/\\&/g')#" "$P"
fi

echo
echo "=== Validation YAML ==="
python3 -c "import yaml,sys; d=yaml.safe_load(open('/opt/traefik/dynamic.yml')); r=[k for k,v in d['http']['routers'].items() if 'nextjs' in k]; print('routers ct-nextjs:', r); print('YAML OK')" 2>&1

echo
echo "=== Nouvelle regle ct-nextjs ==="
grep -A3 '    ct-nextjs:' /opt/traefik/dynamic.yml

echo
echo "=== Attente reload traefik (watch) ==="
sleep 4
echo "=== Test :443 ==="
echo -n "443/ : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/; echo
echo -n "443/connexion : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/connexion; echo
echo -n "443/inscription : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/inscription; echo
echo -n "443/admin : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/admin; echo
echo -n "443/offre-sopecam (sopecam-promote) : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/offre-sopecam; echo
echo -n "444/kiosque (doit rester 200) : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:444/kiosque; echo
echo -n "445/connexion (doit rester 200) : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:445/connexion; echo
