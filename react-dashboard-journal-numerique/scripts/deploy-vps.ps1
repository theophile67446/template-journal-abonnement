# Deploy custom-back-ct (custom admin UI) to VPS
# Usage (from ct/custom-back-ct):
#   powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1 -SkipGitPush
#
# Mirrors the front-ct pattern:
# - (optionally) git push
# - ssh to VPS, update /tmp/custom-back-ct, docker build the image with NEXT_PUBLIC_STRAPI_URL, restart custom-back-ct service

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

Write-Host "=== custom-back-ct VPS deploy ===" -ForegroundColor Cyan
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
echo "=== [custom-back-ct] pull latest in /tmp/custom-back-ct ==="
cd /tmp/custom-back-ct
git fetch origin main
git reset --hard origin/main
echo "Now at commit: \$(git rev-parse --short HEAD)"
echo "Message: \$(git log -1 --pretty=%s)"
echo ""
echo "=== [custom-back-ct] docker build with NEXT_PUBLIC_STRAPI_URL ==="
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/custom-back-ct:latest .
echo ""
echo "=== [custom-back-ct] restart custom-back-ct service ==="
cd /opt/ct
docker compose up -d --no-deps custom-back-ct
docker image prune -f
echo ""
echo "=== [custom-back-ct] status ==="
docker compose ps custom-back-ct
echo ""
echo "=== [custom-back-ct] logs tail ==="
docker logs --tail=20 ct-custom-back-ct-1 2>&1 | cat
echo ""
echo "Deploy of custom-back-ct finished."
"@

$localSh = Join-Path $env:TEMP "custom-back-ct-deploy-$Timestamp.sh"
$remoteSh = "/tmp/custom-back-ct-deploy-$Timestamp.sh"

Set-Content -Path $localSh -Value $RemoteScript -Encoding ASCII

Write-Host ">>> Uploading deploy script to VPS..."
scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $localSh "${VpsHost}:$remoteSh"

Write-Host ">>> Running build + deploy on VPS..."
ssh -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $VpsHost "bash $remoteSh"

Write-Host ""
Write-Host "=== custom-back-ct deploy complete ===" -ForegroundColor Green
Write-Host "Admin should be available via the nginx proxy (usually /admin or dedicated port under srv1603650.hstgr.cloud:444)"

Remove-Item $localSh -Force -ErrorAction SilentlyContinue
