#!/usr/bin/env bash
set -u
cd /opt/patnuc-back
echo "=== versions zod dans le lock ==="
python3 - <<'PY'
import json
lock = json.load(open('/opt/patnuc-back/package-lock.json'))
pkgs = lock.get('packages', {})
print("lockfileVersion:", lock.get('lockfileVersion'))
for k in sorted(pkgs):
    if k.endswith('/zod') or k == 'node_modules/zod':
        print(f"  {k}: {pkgs[k].get('version')}")
print("--- ai ---")
for k in sorted(pkgs):
    if k.endswith('/ai') or k == 'node_modules/ai':
        p = pkgs[k]
        print(f"  {k}: version={p.get('version')}")
        print(f"     peerDeps={p.get('peerDependencies')}")
        print(f"     deps={list((p.get('dependencies') or {}).keys())[:10]}")
print("--- qui depend de ai ? ---")
for k, p in pkgs.items():
    deps = p.get('dependencies') or {}
    if 'ai' in deps:
        print(f"  {k} -> ai@{deps['ai']}")
print("--- zod (les paquets qui demandent zod) ---")
for k, p in pkgs.items():
    deps = {**(p.get('dependencies') or {}), **(p.get('peerDependencies') or {})}
    if 'zod' in deps:
        print(f"  {k} -> zod@{deps['zod']}")
PY
echo
echo "=== .dockerignore ==="
cat .dockerignore 2>/dev/null | head -30
echo
echo "=== historique package.json (5 derniers commits) ==="
git log --oneline -5 -- package.json package-lock.json
echo
echo "=== zod dans package.json ? ==="
grep -n 'zod' package.json || echo "(zod non declare dans package.json)"
