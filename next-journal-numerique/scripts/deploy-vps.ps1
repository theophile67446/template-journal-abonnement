# Deploy next-journal-numerique (blog) to VPS
# Usage (from ct/next-journal-numerique):
#   powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1 -SkipGitPush
#
# This replicates the manual steps from DEPLOY.md but from your Windows machine:
# - (optionally) git push (triggers GH Actions too)
# - ssh to VPS, update /tmp/next-journal-numerique, docker build the image, restart next-journal-numerique

param(
    [switch]$SkipGitPush
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"
$Timestamp = Get-Date -Format "yyyyMMddHHmmss"

if (-not (Test-Path $SshKey)) {
    throw "SSH key not found: $SshKey"
}

Write-Host "=== next-journal-numerique VPS deploy ===" -ForegroundColor Cyan
Write-Host "Project: $ProjectRoot"
Write-Host "VPS: $VpsHost"
Write-Host ""

if (-not $SkipGitPush) {
    Write-Host ">>> git push (to trigger CI + update VPS clones) ..."
    Push-Location $ProjectRoot
    try {
        git status -sb
        git push origin main
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "git push returned non-zero (may be up-to-date or auth issue)"
        } else {
            Write-Host "git push OK" -ForegroundColor Green
        }
    } finally {
        Pop-Location
    }
    Write-Host ""
}

$RemoteScript = @"
#!/bin/bash
set -e
echo "=== [next-journal-numerique] pull latest in /tmp/next-journal-numerique ==="
cd /tmp/next-journal-numerique
git fetch origin main
git reset --hard origin/main
echo "Now at commit: \$(git rev-parse --short HEAD)"
echo "Message: \$(git log -1 --pretty=%s)"
echo ""
echo "=== [next-journal-numerique] docker build with all NEXT_PUBLIC envs ==="
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
  -t next-journal-numerique:latest \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
echo ""
echo "=== [next-journal-numerique] restart next-journal-numerique (force recreate) ==="
cd /opt/ct
docker compose up -d --no-deps --force-recreate next-journal-numerique
docker image prune -f
echo ""
echo "=== [next-journal-numerique] reload nginx (Docker DNS upstream) ==="
docker compose exec -T nginx nginx -t && docker compose exec -T nginx nginx -s reload
echo ""
echo "=== [next-journal-numerique] status ==="
docker compose ps next-journal-numerique
echo ""
echo "=== [next-journal-numerique] logs tail ==="
docker logs --tail=20 ct-next-journal-numerique-1 2>&1 | cat
echo ""
echo "Deploy of next-journal-numerique finished. Public: https://srv1603650.hstgr.cloud:444"
"@

$localSh = Join-Path $env:TEMP "next-journal-numerique-deploy-$Timestamp.sh"
$remoteSh = "/tmp/next-journal-numerique-deploy-$Timestamp.sh"

Set-Content -Path $localSh -Value $RemoteScript -Encoding ASCII

Write-Host ">>> Uploading deploy script to VPS..."
scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $localSh "${VpsHost}:$remoteSh"

Write-Host ">>> Running build + deploy on VPS (this can take time on first build, cached layers are fast)..."
ssh -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $VpsHost "bash $remoteSh"

Write-Host ""
Write-Host "=== next-journal-numerique deploy complete ===" -ForegroundColor Green
Write-Host "Check: https://srv1603650.hstgr.cloud:444" 
Write-Host "Also via GH Actions if push was done: https://github.com/theophile67446/next-journal-numerique/actions"

Remove-Item $localSh -Force -ErrorAction SilentlyContinue
