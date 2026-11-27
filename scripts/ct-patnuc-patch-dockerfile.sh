#!/usr/bin/env bash
# Patch Dockerfile patnuc : garantir un zod racine (fix zod/v4 pour ai)
set -u
DF=/opt/patnuc-back/Dockerfile
cp "$DF" "$DF.bak-$(date +%Y%m%d%H%M%S)"

python3 - "$DF" <<'PYEOF'
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

old = "RUN npm ci --legacy-peer-deps\n"
new = "RUN npm ci --legacy-peer-deps && npm install --no-save --legacy-peer-deps zod@3.25.76\n"

if "zod@3.25.76" in s:
    print("patch deja applique")
elif s.count(old) == 1:
    s = s.replace(old, new, 1)
    open(p, 'w', encoding='utf-8').write(s)
    print("patch applique (stage deps)")
else:
    print(f"ABORT: '{old.strip()}' trouve {s.count(old)} fois")
    sys.exit(2)
PYEOF

echo
echo "=== ligne modifiee ==="
grep -n 'npm ci' "$DF"
echo
echo "=== npm ci restants (runner) ==="
grep -n 'only=production' "$DF"
