#!/usr/bin/env bash
# Correction : restaure le compose et reinsere correctement service + volume
set -u
COMPOSE=/opt/ct/docker-compose.vps.yml
BAK=$(ls -t /opt/ct/docker-compose.vps.yml.bak-patnuc-* 2>/dev/null | head -1)
echo "restauration depuis: $BAK"
cp "$BAK" "$COMPOSE"

python3 - "$COMPOSE" <<'PYEOF'
import sys, re
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

service = """  strapi-patnuc:
    image: ghcr.io/theophile67446/patnuc-back:latest
    restart: unless-stopped
    depends_on:
      mysql:
        condition: service_healthy
    environment:
      NODE_ENV: production
      HOST: 0.0.0.0
      PORT: 8080
      APP_KEYS: ${PATNUC_STRAPI_APP_KEYS}
      API_TOKEN_SALT: ${PATNUC_STRAPI_API_TOKEN_SALT}
      ADMIN_JWT_SECRET: ${PATNUC_STRAPI_ADMIN_JWT_SECRET}
      TRANSFER_TOKEN_SALT: ${PATNUC_STRAPI_TRANSFER_TOKEN_SALT}
      JWT_SECRET: ${PATNUC_STRAPI_JWT_SECRET}
      DATABASE_CLIENT: mysql
      DATABASE_HOST: mysql
      DATABASE_PORT: 3306
      DATABASE_NAME: ${PATNUC_MYSQL_DATABASE}
      DATABASE_USERNAME: ${PATNUC_MYSQL_USER}
      DATABASE_PASSWORD: ${PATNUC_MYSQL_PASSWORD}
      DATABASE_SSL: "false"
      PUBLIC_URL: https://srv1603650.hstgr.cloud:1339
      STRAPI_ADMIN_URL: https://srv1603650.hstgr.cloud:1339/admin
      PROXY_ENABLED: "true"
      STRAPI_TELEMETRY_DISABLED: "true"
      R2_ACCESS_KEY_ID: ${R2_ACCESS_KEY_ID}
      R2_SECRET_ACCESS_KEY: ${R2_SECRET_ACCESS_KEY}
      R2_BUCKET: ${R2_BUCKET}
      R2_ENDPOINT: ${R2_ENDPOINT}
      R2_PUBLIC_URL: ${R2_PUBLIC_URL}
    volumes:
      - patnuc_strapi_uploads:/app/public/uploads
    networks:
      - journal-numerique-net
      - traefik-net

"""
anchor = "\n  nginx:\n"
assert anchor in s, "ancre nginx introuvable"
s = s.replace(anchor, "\n" + service + "  nginx:\n", 1)
print("[compose] service strapi-patnuc ajoute")

# volume : uniquement la cle top-level 'volumes:' (debut de ligne, sans indentation)
new_s, n = re.subn(r'(?m)^volumes:$', 'volumes:\n  patnuc_strapi_uploads:', s, count=1)
assert n == 1, f"cle volumes top-level non trouvee (n={n})"
s = new_s
print("[compose] volume patnuc_strapi_uploads declare (top-level)")

open(p, 'w', encoding='utf-8').write(s)
PYEOF

echo
echo "=== Validation YAML compose ==="
python3 -c "
import yaml
d = yaml.safe_load(open('$COMPOSE'))
print('YAML OK')
print('services:', sorted(d['services'].keys()))
print('volumes:', sorted(d['volumes'].keys()))
print('strapi-patnuc service key present:', 'strapi-patnuc' in d['services'])
"
