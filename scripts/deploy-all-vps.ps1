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

pull_repo /tmp/back-abonnement back-abonnement
pull_repo /tmp/abonnement abonnement
pull_repo /tmp/back-ct back-ct
pull_repo /tmp/front-ct front-ct
pull_repo /tmp/custom-back-ct custom-back-ct

echo ""
echo "=== Build back-abonnement (strapi) ==="
cd /tmp/back-abonnement
docker build -t ghcr.io/theophile67446/back-abonnement-ct:latest .

echo ""
echo "=== Build abonnement (nextjs) ==="
cd /tmp/abonnement
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t ghcr.io/theophile67446/abonnement-cameroun-tribune:latest .

echo ""
echo "=== Build back-ct (strapi-ct) ==="
cd /tmp/back-ct
docker build -t ghcr.io/theophile67446/back-blog-ct:latest .

echo ""
echo "=== Build front-ct (nextjs-ct) ==="
cd /tmp/front-ct
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t ghcr.io/theophile67446/front-blog-ct:latest .

echo ""
echo "=== Build custom-back-ct ==="
cd /tmp/custom-back-ct
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/custom-back-ct:latest .

echo ""
echo "=== Restart services ==="
cd /opt/ct
docker compose up -d --no-deps --force-recreate strapi nextjs strapi-ct nextjs-ct custom-back-ct
docker compose restart nginx
echo "nginx restarted (upstream DNS refresh)"
docker image prune -f

echo ""
echo "=== Status ==="
docker compose ps strapi nextjs strapi-ct nextjs-ct custom-back-ct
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
