#!/bin/bash
# Met à jour /opt/ct/.env et docker-compose.yml pour la sync SSO CT ↔ Abonnement
# Usage (sur VPS) : bash /tmp/update-vps-sso-env.sh
set -euo pipefail

CT_DIR="/opt/ct"
ENV_FILE="$CT_DIR/.env"
COMPOSE_FILE="$CT_DIR/docker-compose.yml"

if [ ! -d "$CT_DIR" ]; then
  echo "ERREUR: $CT_DIR introuvable"
  exit 1
fi

touch "$ENV_FILE"

set_env() {
  local key="$1"
  local value="$2"
  if grep -q "^${key}=" "$ENV_FILE" 2>/dev/null; then
    sed -i "s|^${key}=.*|${key}=${value}|" "$ENV_FILE"
  else
    echo "${key}=${value}" >> "$ENV_FILE"
  fi
}

get_env() {
  local key="$1"
  grep -E "^${key}=" "$ENV_FILE" 2>/dev/null | head -1 | cut -d= -f2- || true
}

ensure_secret() {
  local key="$1"
  local current
  current="$(get_env "$key")"
  if [ -n "$current" ] && [ "${#current}" -ge 32 ]; then
    echo "  $key déjà défini (${#current} chars)"
    return 0
  fi
  local generated
  generated="$(openssl rand -base64 48 | tr -d '\n/+=' | head -c 48)"
  set_env "$key" "$generated"
  echo "  $key généré (${#generated} chars)"
}

echo "=== SSO env — $(date -Iseconds) ==="

ensure_secret "SESSION_SECRET"
ensure_secret "SSO_SHARED_SECRET"

set_env "NEXT_PUBLIC_CT_URL" "https://srv1603650.hstgr.cloud:444"
set_env "ABONNEMENT_URL" "https://srv1603650.hstgr.cloud"
set_env "NEXT_PUBLIC_ABONNEMENT_URL" "https://srv1603650.hstgr.cloud"
set_env "SSO_CORS_ORIGINS" "https://srv1603650.hstgr.cloud:444"

# VPS transitoire (ports différents) : pas de domaine cookie partagé
if grep -q "^COOKIE_DOMAIN=" "$ENV_FILE" 2>/dev/null; then
  sed -i 's|^COOKIE_DOMAIN=.*|COOKIE_DOMAIN=|' "$ENV_FILE"
else
  echo "COOKIE_DOMAIN=" >> "$ENV_FILE"
fi

echo ""
echo "--- Variables SSO (noms uniquement, valeurs masquées) ---"
grep -E '^(SESSION_SECRET|SSO_SHARED_SECRET|NEXT_PUBLIC_CT_URL|ABONNEMENT_URL|NEXT_PUBLIC_ABONNEMENT_URL|SSO_CORS_ORIGINS|COOKIE_DOMAIN)=' "$ENV_FILE" \
  | sed 's/=.*$/=***masked***/'

echo ""
echo "=== Mise à jour docker-compose.yml (section nextjs / next-journal-numerique) ==="

# Backup
cp "$COMPOSE_FILE" "${COMPOSE_FILE}.bak.$(date +%Y%m%d%H%M%S)"

patch_nextjs_block() {
  local service="$1"
  python3 - "$COMPOSE_FILE" "$service" <<'PY'
import sys, re

path, service = sys.argv[1], sys.argv[2]
text = open(path, encoding="utf-8").read()

sso_vars = {
    "nextjs": [
        "      STRAPI_API_TOKEN: ${STRAPI_API_TOKEN}",
        "      SESSION_SECRET: ${SESSION_SECRET}",
        "      SSO_SHARED_SECRET: ${SSO_SHARED_SECRET}",
        "      NEXT_PUBLIC_CT_URL: ${NEXT_PUBLIC_CT_URL}",
        "      SSO_CORS_ORIGINS: ${SSO_CORS_ORIGINS}",
        "      COOKIE_DOMAIN: ${COOKIE_DOMAIN:-}",
    ],
    "next-journal-numerique": [
        "      SESSION_SECRET: ${SESSION_SECRET}",
        "      SSO_SHARED_SECRET: ${SSO_SHARED_SECRET}",
        "      ABONNEMENT_URL: http://next-abonnement-numerique:3000",
        "      NEXT_PUBLIC_ABONNEMENT_URL: ${NEXT_PUBLIC_ABONNEMENT_URL}",
        "      ABONNEMENT_API_URL: http://next-abonnement-numerique:3000",
    ],
}

wanted = sso_vars[service]
pattern = rf"(  {re.escape(service)}:\n(?:.*\n)*?    environment:\n)((?:      [^\n]+\n)*?)(    networks:)"
m = re.search(pattern, text)
if not m:
    print(f"WARN: bloc {service} non trouvé", file=sys.stderr)
    sys.exit(0)

env_block = m.group(2)
lines = [ln for ln in env_block.splitlines(keepends=True) if ln.strip()]
force_keys = {
    "next-journal-numerique": {"ABONNEMENT_URL", "ABONNEMENT_API_URL"},
}
forced = force_keys.get(service, set())

new_lines = []
seen_forced = set()
for ln in lines:
    key = ln.split(":")[0].strip() if ":" in ln else ""
    if key in forced:
        replacement = next((v for v in wanted if v.split(":")[0].strip() == key), None)
        if replacement:
            new_lines.append(replacement + "\n")
            seen_forced.add(key)
        continue
    new_lines.append(ln)

existing_keys = {ln.split(":")[0].strip() for ln in new_lines if ":" in ln}
for var in wanted:
    key = var.split(":")[0].strip()
    if key not in existing_keys:
        new_lines.append(var + "\n")

new_env = "".join(new_lines)
new_text = text[: m.start(2)] + new_env + text[m.end(2) :]
open(path, "w", encoding="utf-8").write(new_text)
print(f"  {service}: variables SSO injectées")
PY
}

patch_nextjs_block "nextjs"
patch_nextjs_block "next-journal-numerique"

echo ""
echo "=== Pull images récentes (next-journal-numerique / abonnement) ==="
cd "$CT_DIR"
docker compose pull nextjs next-journal-numerique || true

echo ""
echo "=== Redémarrage nextjs + next-journal-numerique + nginx (DNS upstream) ==="
docker compose up -d --no-deps --force-recreate nextjs next-journal-numerique
docker compose restart nginx

echo ""
echo "=== Vérification runtime (noms de variables) ==="
for c in ct-nextjs-1 ct-next-journal-numerique-1; do
  if docker exec "$c" sh -c 'test -n "$SESSION_SECRET" && test -n "$SSO_SHARED_SECRET"' 2>/dev/null; then
    echo "  $c: SESSION_SECRET + SSO_SHARED_SECRET présents"
  else
    echo "  $c: variables SSO manquantes"
  fi
done

echo ""
echo "=== Smoke HTTP ==="
curl -s "https://srv1603650.hstgr.cloud:444/api/auth/session" || true
echo ""
curl -sI "https://srv1603650.hstgr.cloud:444/subscription" | head -3 || true
echo ""
echo "=== Terminé ==="
