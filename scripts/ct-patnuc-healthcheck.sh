#!/usr/bin/env bash
# Ajoute un healthcheck IPv4 (127.0.0.1) au service strapi-patnuc
set -u
COMPOSE=/opt/ct/docker-compose.vps.yml
cp "$COMPOSE" "$COMPOSE.bak-hc-$(date +%Y%m%d%H%M%S)"

python3 - "$COMPOSE" <<'PYEOF'
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

if '127.0.0.1:8080/api/health' in s:
    print("healthcheck deja present")
else:
    anchor = "      R2_PUBLIC_URL: ${R2_PUBLIC_URL}\n    volumes:\n      - patnuc_strapi_uploads:/app/public/uploads\n"
    assert anchor in s, "ancre strapi-patnuc introuvable"
    hc = ("      R2_PUBLIC_URL: ${R2_PUBLIC_URL}\n"
          "    healthcheck:\n"
          "      test: [\"CMD-SHELL\", \"wget --no-verbose --tries=1 --spider http://127.0.0.1:8080/api/health || exit 1\"]\n"
          "      interval: 30s\n"
          "      timeout: 10s\n"
          "      start_period: 120s\n"
          "      retries: 3\n"
          "    volumes:\n"
          "      - patnuc_strapi_uploads:/app/public/uploads\n")
    s = s.replace(anchor, hc, 1)
    open(p, 'w', encoding='utf-8').write(s)
    print("healthcheck IPv4 ajoute")
PYEOF

echo "=== Validation YAML ==="
python3 -c "import yaml; d=yaml.safe_load(open('$COMPOSE')); print('YAML OK'); print('hc:', d['services']['strapi-patnuc'].get('healthcheck',{}).get('test'))"
