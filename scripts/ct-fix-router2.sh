#!/usr/bin/env bash
# Nettoie la regle ct-nextjs : uniquement Host(srv1603650.hstgr.cloud) comme le backup du 14/07
set -u
P=/opt/traefik/dynamic.yml

OLD='rule: "Host(`srv1603650.hstgr.cloud`) || Host(`abonnement-cameroun-tribune.vercel.app`) || Host(`ct.abonnement-cameroun-tribune.vercel.app`)"'
NEW='rule: "Host(`srv1603650.hstgr.cloud`)"'

python3 - "$P" "$OLD" "$NEW" <<'PYEOF'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding='utf-8').read()
c = s.count(old)
print(f"occurrences: {c}")
if c != 1:
    print("ABORT")
    sys.exit(2)
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
print("regle simplifiee")
PYEOF

echo "=== Validation YAML ==="
python3 -c "import yaml; yaml.safe_load(open('/opt/traefik/dynamic.yml')); print('YAML OK')"

echo "=== Nouvelle regle ==="
grep -A2 '    ct-nextjs:' /opt/traefik/dynamic.yml | head -3

sleep 4
echo "=== Tests ==="
echo -n "443/ : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/; echo
echo -n "443/admin : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud/admin; echo
echo -n "444/kiosque : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:444/kiosque; echo
echo -n "445/connexion : "; curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:445/connexion; echo
echo "=== Erreurs ACME recentes (post-changement) ? ==="
sleep 2
docker logs --since 30s traefik 2>&1 | grep -iE 'acme|vercel.app' | tail -5 || echo "(aucune nouvelle erreur ACME)"
