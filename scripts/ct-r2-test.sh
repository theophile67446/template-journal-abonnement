#!/usr/bin/env bash
set -u
# Charge les vars R2 depuis /opt/ct/.env
R2_ACCESS_KEY_ID=$(grep -E '^R2_ACCESS_KEY_ID=' /opt/ct/.env | cut -d= -f2-)
R2_SECRET_ACCESS_KEY=$(grep -E '^R2_SECRET_ACCESS_KEY=' /opt/ct/.env | cut -d= -f2-)
R2_BUCKET=$(grep -E '^R2_BUCKET=' /opt/ct/.env | cut -d= -f2-)
R2_ENDPOINT=$(grep -E '^R2_ENDPOINT=' /opt/ct/.env | cut -d= -f2-)

export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION=auto

echo "=== Test connexion R2 : listing racine du bucket '$R2_BUCKET' ==="
aws s3 ls "s3://$R2_BUCKET/" --endpoint-url "$R2_ENDPOINT" 2>&1 | head -30
echo
echo "=== Recherche d'un prefixe db-backups/ ==="
aws s3 ls "s3://$R2_BUCKET/db-backups/" --endpoint-url "$R2_ENDPOINT" 2>&1 | head -20
echo
echo "=== Recherche de sauvegardes (*.sql / *.sql.gz) ==="
aws s3 ls "s3://$R2_BUCKET/" --recursive --endpoint-url "$R2_ENDPOINT" 2>&1 | grep -iE '\.sql|backup' | head -20 || echo "(aucun fichier .sql/backup dans le bucket)"
echo
echo "=== Taille totale du bucket ==="
aws s3 ls "s3://$R2_BUCKET/" --recursive --summarize --endpoint-url "$R2_ENDPOINT" 2>&1 | tail -4
