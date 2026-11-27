#!/usr/bin/env bash
# Configure patnuc : service compose + traefik 1339
# Idempotent + backups + validation YAML
set -u

COMPOSE=/opt/ct/docker-compose.vps.yml
TRAEFIK_YML=/opt/traefik/traefik.yml
TRAEFIK_COMPOSE=/opt/traefik/docker-compose.yml
DYNAMIC=/opt/traefik/dynamic.yml
TS=$(date +%Y%m%d%H%M%S)

cp "$COMPOSE" "$COMPOSE.bak-patnuc-$TS"
cp "$TRAEFIK_YML" "$TRAEFIK_YML.bak-patnuc-$TS"
cp "$TRAEFIK_COMPOSE" "$TRAEFIK_COMPOSE.bak-patnuc-$TS"
cp "$DYNAMIC" "$DYNAMIC.bak-patnuc-$TS"
echo "backups crees (*.bak-patnuc-$TS)"

python3 - "$COMPOSE" "$TRAEFIK_YML" "$TRAEFIK_COMPOSE" "$DYNAMIC" <<'PYEOF'
import sys
compose_p, traefik_p, traefikcompose_p, dynamic_p = sys.argv[1:5]

# ---------- 1. docker-compose.vps.yml : service strapi-patnuc ----------
s = open(compose_p, encoding='utf-8').read()
if 'strapi-patnuc:' in s:
    print("[compose] service strapi-patnuc deja present, skip")
else:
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
    anchor = "  nginx:\n"
    assert anchor in s, "ancre 'nginx:' introuvable dans compose"
    s = s.replace(anchor, service + anchor, 1)
    print("[compose] service strapi-patnuc ajoute")

# volume
if 'patnuc_strapi_uploads:' not in s.split('networks:')[0]:
    anchor_v = "volumes:\n"
    assert anchor_v in s, "ancre 'volumes:' introuvable"
    s = s.replace(anchor_v, anchor_v + "  patnuc_strapi_uploads:\n", 1)
    print("[compose] volume patnuc_strapi_uploads declare")
else:
    print("[compose] volume deja declare")
open(compose_p, 'w', encoding='utf-8').write(s)

# ---------- 2. traefik.yml : entrypoint 1339 ----------
t = open(traefik_p, encoding='utf-8').read()
if 'ct-strapi-patnuc:' in t:
    print("[traefik.yml] entrypoint deja present, skip")
else:
    anchor = '  ct-strapi-journal-numerique:\n    address: ":1338"\n'
    assert anchor in t, "ancre entrypoint ct-strapi-journal-numerique introuvable"
    t = t.replace(anchor, anchor + '  ct-strapi-patnuc:\n    address: ":1339"\n', 1)
    print("[traefik.yml] entrypoint ct-strapi-patnuc:1339 ajoute")
open(traefik_p, 'w', encoding='utf-8').write(t)

# ---------- 3. traefik/docker-compose.yml : port 1339 ----------
tc = open(traefikcompose_p, encoding='utf-8').read()
if '"1339:1339"' in tc:
    print("[traefik-compose] port 1339 deja present, skip")
else:
    anchor = '      - "1338:1338"\n'
    assert anchor in tc, "ancre port 1338 introuvable"
    tc = tc.replace(anchor, anchor + '      - "1339:1339"\n', 1)
    print("[traefik-compose] port 1339:1339 ajoute")
open(traefikcompose_p, 'w', encoding='utf-8').write(tc)

# ---------- 4. dynamic.yml : router + service ----------
d = open(dynamic_p, encoding='utf-8').read()
if 'ct-strapi-patnuc-port:' in d:
    print("[dynamic.yml] router deja present, skip")
else:
    router_anchor = '    sopecam-promote:\n      rule: "Host(`srv1603650.hstgr.cloud`) && PathPrefix(`/offre-sopecam`)"'
    assert router_anchor in d, "ancre router sopecam-promote introuvable"
    router = """    ct-strapi-patnuc-port:
      rule: "Host(`srv1603650.hstgr.cloud`)"
      service: ct-strapi-patnuc
      entryPoints: [ct-strapi-patnuc]
      tls:
        certResolver: letsencrypt

"""
    d = d.replace(router_anchor, router + router_anchor, 1)
    print("[dynamic.yml] router ct-strapi-patnuc-port ajoute")

    svc_anchor = '    sopecam-promote:\n      loadBalancer:'
    assert svc_anchor in d, "ancre service sopecam-promote introuvable"
    svc = """    ct-strapi-patnuc:
      loadBalancer:
        servers:
          - url: "http://ct-strapi-patnuc-1:8080"

"""
    d = d.replace(svc_anchor, svc + svc_anchor, 1)
    print("[dynamic.yml] service ct-strapi-patnuc ajoute")
open(dynamic_p, 'w', encoding='utf-8').write(d)
PYEOF

echo
echo "=== Validation YAML ==="
for f in "$COMPOSE" "$TRAEFIK_YML" "$TRAEFIK_COMPOSE" "$DYNAMIC"; do
  python3 -c "import yaml,sys; yaml.safe_load(open('$f')); print('OK  $f')" 2>&1 | tail -1
done
