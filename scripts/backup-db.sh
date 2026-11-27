#!/usr/bin/env bash
# =============================================================================
# CT-DIGITAL — Sauvegarde automatique des bases de données vers Cloudflare R2
# Fichier à déposer sur le VPS : /opt/ct/scripts/backup-db.sh
# Crontab : 0 2 */3 * * /opt/ct/scripts/backup-db.sh >> /var/log/ct-backup.log 2>&1
# =============================================================================

set -euo pipefail

# --- Configuration -----------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="/opt/ct"
ENV_FILE="$COMPOSE_DIR/.env"
TIMESTAMP=$(date +"%Y-%m-%d_%H%M%S")
TMP_DIR=$(mktemp -d /tmp/ct-backup-XXXXXX)
R2_PREFIX="db-backups"         # Dossier dans le bucket R2
RETENTION_COUNT=10             # Garder les 10 dernières sauvegardes (~30 jours)
LOG_PREFIX="[CT-BACKUP][$TIMESTAMP]"

# --- Nettoyage automatique du répertoire temporaire --------------------------
trap 'rm -rf "$TMP_DIR"' EXIT

# --- Fonctions utilitaires ---------------------------------------------------
log()  { echo "$LOG_PREFIX $*"; }
fail() { echo "$LOG_PREFIX ERROR: $*" >&2; exit 1; }

# --- Chargement des variables d'environnement --------------------------------
[[ -f "$ENV_FILE" ]] || fail ".env introuvable : $ENV_FILE"

# Lecture sélective des variables nécessaires (pas d'export global du .env)
get_env() {
  grep -E "^${1}=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"' | tr -d "'"
}

MYSQL_USER=$(get_env MYSQL_USER)
MYSQL_PASSWORD=$(get_env MYSQL_PASSWORD)
MYSQL_DATABASE=$(get_env MYSQL_DATABASE)

POSTGRES_USER=$(get_env POSTGRES_USER)
POSTGRES_PASSWORD=$(get_env POSTGRES_PASSWORD)
POSTGRES_DB=$(get_env POSTGRES_DB)

R2_ACCESS_KEY_ID=$(get_env R2_ACCESS_KEY_ID)
R2_SECRET_ACCESS_KEY=$(get_env R2_SECRET_ACCESS_KEY)
R2_BUCKET=$(get_env R2_BUCKET)
R2_ENDPOINT=$(get_env R2_ENDPOINT)

# Vérification des variables critiques
for var in MYSQL_USER MYSQL_PASSWORD MYSQL_DATABASE \
           POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB \
           R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET R2_ENDPOINT; do
  [[ -n "${!var}" ]] || fail "Variable manquante dans .env : $var"
done

# --- Configuration AWS CLI pour R2 -------------------------------------------
export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION="auto"

R2_S3_URL="s3://$R2_BUCKET/$R2_PREFIX"

# Alias pour les commandes aws s3 avec l'endpoint R2
aws_r2() {
  aws --endpoint-url "$R2_ENDPOINT" s3 "$@"
}

# --- Vérification des outils -------------------------------------------------
command -v docker &>/dev/null || fail "docker non trouvé"
command -v aws    &>/dev/null || fail "aws CLI non trouvé — installer avec : apt install awscli"
command -v gzip   &>/dev/null || fail "gzip non trouvé"

# --- Vérification que les conteneurs tournent --------------------------------
docker ps --format '{{.Names}}' | grep -q '^ct-mysql$' \
  || docker ps --format '{{.Names}}' | grep -q 'mysql' \
  || fail "Conteneur MySQL introuvable ou arrêté"

docker ps --format '{{.Names}}' | grep -q '^ct-postgres$' \
  || docker ps --format '{{.Names}}' | grep -q 'postgres' \
  || fail "Conteneur PostgreSQL introuvable ou arrêté"

# Récupérer le nom exact du conteneur (préfixe docker compose variable)
MYSQL_CONTAINER=$(docker ps --format '{{.Names}}' | grep 'mysql' | head -1)
POSTGRES_CONTAINER=$(docker ps --format '{{.Names}}' | grep 'postgres' | head -1)

log "Conteneur MySQL    : $MYSQL_CONTAINER"
log "Conteneur Postgres : $POSTGRES_CONTAINER"

# =============================================================================
# 1. DUMP MySQL (strapi-journal-numerique)
# =============================================================================
MYSQL_DUMP_FILE="$TMP_DIR/mysql_${MYSQL_DATABASE}_${TIMESTAMP}.sql.gz"

log "Dump MySQL '$MYSQL_DATABASE' en cours..."

docker exec "$MYSQL_CONTAINER" \
  mysqldump \
    --user="$MYSQL_USER" \
    --password="$MYSQL_PASSWORD" \
    --single-transaction \
    --quick \
    --lock-tables=false \
    --routines \
    --triggers \
    "$MYSQL_DATABASE" \
  | gzip -9 > "$MYSQL_DUMP_FILE"

MYSQL_SIZE=$(du -sh "$MYSQL_DUMP_FILE" | cut -f1)
log "Dump MySQL terminé : $MYSQL_SIZE"

# =============================================================================
# 2. DUMP PostgreSQL (strapi-abonnement-numerique)
# =============================================================================
POSTGRES_DUMP_FILE="$TMP_DIR/postgres_${POSTGRES_DB}_${TIMESTAMP}.sql.gz"

log "Dump PostgreSQL '$POSTGRES_DB' en cours..."

docker exec -e PGPASSWORD="$POSTGRES_PASSWORD" "$POSTGRES_CONTAINER" \
  pg_dump \
    --username="$POSTGRES_USER" \
    --no-password \
    --format=plain \
    --no-acl \
    --no-owner \
    "$POSTGRES_DB" \
  | gzip -9 > "$POSTGRES_DUMP_FILE"

POSTGRES_SIZE=$(du -sh "$POSTGRES_DUMP_FILE" | cut -f1)
log "Dump PostgreSQL terminé : $POSTGRES_SIZE"

# =============================================================================
# 3. Upload vers Cloudflare R2
# =============================================================================
log "Upload vers R2 bucket='$R2_BUCKET' prefix='$R2_PREFIX'..."

aws_r2 cp "$MYSQL_DUMP_FILE" \
  "$R2_S3_URL/mysql/$(basename "$MYSQL_DUMP_FILE")" \
  --no-progress \
  && log "MySQL uploadé : $(basename "$MYSQL_DUMP_FILE")" \
  || fail "Échec upload MySQL vers R2"

aws_r2 cp "$POSTGRES_DUMP_FILE" \
  "$R2_S3_URL/postgres/$(basename "$POSTGRES_DUMP_FILE")" \
  --no-progress \
  && log "PostgreSQL uploadé : $(basename "$POSTGRES_DUMP_FILE")" \
  || fail "Échec upload PostgreSQL vers R2"

# =============================================================================
# 4. Rotation — supprimer les sauvegardes au-delà de RETENTION_COUNT
# =============================================================================
log "Rotation : conservation des $RETENTION_COUNT dernières sauvegardes..."

for DB_PREFIX in mysql postgres; do
  REMOTE_PATH="$R2_S3_URL/$DB_PREFIX/"

  # Lister les fichiers triés par date (du plus ancien au plus récent)
  BACKUPS=$(aws_r2 ls "$REMOTE_PATH" \
    | sort \
    | awk '{print $NF}' \
    | grep -E "\.sql\.gz$" || true)

  TOTAL=$(echo "$BACKUPS" | grep -c "." || true)

  if [[ "$TOTAL" -gt "$RETENTION_COUNT" ]]; then
    TO_DELETE=$((TOTAL - RETENTION_COUNT))
    log "[$DB_PREFIX] $TOTAL sauvegardes trouvées → suppression de $TO_DELETE ancienne(s)"

    echo "$BACKUPS" | head -n "$TO_DELETE" | while read -r FILE; do
      [[ -n "$FILE" ]] && aws_r2 rm "$REMOTE_PATH$FILE" \
        && log "[$DB_PREFIX] Supprimé : $FILE"
    done
  else
    log "[$DB_PREFIX] $TOTAL sauvegarde(s) — rien à supprimer"
  fi
done

# =============================================================================
# 5. Résumé
# =============================================================================
log "======================================================"
log "Sauvegarde terminée avec succès"
log "  MySQL    : $(basename "$MYSQL_DUMP_FILE")  ($MYSQL_SIZE)"
log "  Postgres : $(basename "$POSTGRES_DUMP_FILE")  ($POSTGRES_SIZE)"
log "  Destination : $R2_S3_URL"
log "======================================================"
