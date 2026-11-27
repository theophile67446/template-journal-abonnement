# Déploiement complet plateforme CT + Abonnement sur VPS
# Usage: powershell -ExecutionPolicy Bypass -File scripts/deploy-all-vps.ps1
# Prérequis: git push déjà effectué, clé SSH ~/.ssh/id_ed25519

param(
    [switch]$SkipGitPull
)

$ErrorActionPreference = "Stop"
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"
$Timestamp = Get-Date -Format "yyyyMMddHHmmss"

if (-not (Test-Path $SshKey)) {
    throw "Cle SSH introuvable: $SshKey"
}

$RemoteScript = @'
#!/bin/bash
set -e
echo "=== Deploy plateforme Cameroon Tribune — $(date -Iseconds) ==="

pull_repo() {
  local dir="$1"
  local label="$2"
  if [ ! -d "$dir/.git" ]; then
    echo "[skip] $label — pas de repo dans $dir"
    return 0
  fi
  echo "--- git pull $label ($dir) ---"
  cd "$dir"
  git fetch origin main
  git reset --hard origin/main
  echo "  commit: $(git rev-parse --short HEAD) — $(git log -1 --pretty=%s)"
}

pull_repo /tmp/strapi-abonnement-numerique strapi-abonnement-numerique
pull_repo /tmp/next-abonnement-numerique next-abonnement-numerique
pull_repo /tmp/strapi-journal-numerique strapi-journal-numerique
pull_repo /tmp/next-journal-numerique next-journal-numerique
pull_repo /tmp/react-dashboard-journal-numerique react-dashboard-journal-numerique

echo ""
echo "=== Build strapi-abonnement-numerique (strapi) ==="
cd /tmp/strapi-abonnement-numerique
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .

echo ""
echo "=== Build abonnement (nextjs) ==="
cd /tmp/next-abonnement-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .

echo ""
echo "=== Build strapi-journal-numerique (strapi-journal-numerique) ==="
cd /tmp/strapi-journal-numerique
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .

echo ""
echo "=== Build next-journal-numerique (next-journal-numerique) ==="
cd /tmp/next-journal-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

echo ""
echo "=== Build react-dashboard-journal-numerique ==="
cd /tmp/react-dashboard-journal-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/react-dashboard-journal-numerique:latest .

echo ""
echo "=== Restart services ==="
cd /opt/ct
docker compose up -d --no-deps --force-recreate strapi nextjs strapi-journal-numerique next-journal-numerique react-dashboard-journal-numerique
docker compose restart nginx
echo "nginx restarted (upstream DNS refresh)"
docker image prune -f

echo ""
echo "=== Status ==="
docker compose ps strapi nextjs strapi-journal-numerique next-journal-numerique react-dashboard-journal-numerique
echo ""
echo "Deploy termine."
'@

$localSh = Join-Path $env:TEMP "deploy-all-vps-$Timestamp.sh"
$remoteSh = "/tmp/deploy-all-vps-$Timestamp.sh"
$unixScript = $RemoteScript -replace "`r`n", "`n"
[System.IO.File]::WriteAllText($localSh, $unixScript, [System.Text.UTF8Encoding]::new($false))

Write-Host "=== Upload script deploy VPS ===" -ForegroundColor Cyan
scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $localSh "${VpsHost}:${remoteSh}"

Write-Host "=== Execution sur VPS (15-30 min) ===" -ForegroundColor Cyan
ssh -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $VpsHost "chmod +x $remoteSh && bash $remoteSh"

Write-Host "=== Deploy VPS termine ===" -ForegroundColor Green
