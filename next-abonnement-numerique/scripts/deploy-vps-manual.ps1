# Deploiement manuel VPS (sans GitHub Actions)
# Usage: powershell -ExecutionPolicy Bypass -File scripts/deploy-vps-manual.ps1

param(
    [switch]$SkipGitPush,
    [switch]$StrapiOnly,
    [switch]$NextOnly
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendRoot = Join-Path $ProjectRoot "backend"
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"
$Timestamp = Get-Date -Format "yyyyMMddHHmmss"

if (-not (Test-Path $SshKey)) {
    throw "Cle SSH introuvable: $SshKey"
}

function Invoke-GitPush {
    param([string]$Dir, [string]$Label)
    if (-not (Test-Path (Join-Path $Dir ".git"))) {
        Write-Host "[git] $Label : pas de depot, ignore."
        return
    }
    Push-Location $Dir
    try {
        git status -sb 2>&1 | ForEach-Object { Write-Host "[git][$Label] $_" }
        git push origin main 2>&1 | ForEach-Object { Write-Host $_ }
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "[$Label] git push a echoue (remote peut-etre deja a jour)."
        } else {
            Write-Host "[git] $Label push OK."
        }
    } finally {
        Pop-Location
    }
}

function Deploy-StrapiOnVps {
    if (-not (Test-Path $BackendRoot)) {
        throw "Dossier backend introuvable: $BackendRoot"
    }

    $Archive = Join-Path $env:TEMP "ct-backend-deploy-$Timestamp.tgz"
    $RemoteScript = Join-Path $env:TEMP "ct-backend-deploy-$Timestamp.sh"
    $remoteDir = "/opt/ct-build/backend-$Timestamp"

    Write-Host "[strapi] Archive backend..."
    if (Test-Path $Archive) { Remove-Item $Archive -Force }

    & tar -czf $Archive `
        --exclude=node_modules `
        --exclude=.git `
        --exclude=.tmp `
        --exclude=dist `
        --exclude=.cache `
        -C $BackendRoot .

    if ($LASTEXITCODE -ne 0) { throw "tar backend failed" }

    @"
set -e
mkdir -p $remoteDir
tar -xzf /tmp/ct-backend-deploy.tgz -C $remoteDir
rm -f /tmp/ct-backend-deploy.tgz
cd $remoteDir
echo Docker build Strapi...
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .
ln -sfn $remoteDir /opt/ct-build/backend-current
cd /opt/ct
docker compose up -d --no-deps strapi
sleep 8
docker compose ps strapi
docker logs ct-strapi-1 --tail 15
"@ | Set-Content -Path $RemoteScript -Encoding ASCII

    Write-Host "[strapi] Upload vers VPS..."
    scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $Archive "${VpsHost}:/tmp/ct-backend-deploy.tgz"
    scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $RemoteScript "${VpsHost}:/tmp/ct-backend-deploy.sh"

    Write-Host "[strapi] Build et restart sur VPS (peut prendre 10-20 min)..."
    ssh -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $VpsHost "bash /tmp/ct-backend-deploy.sh"
    Write-Host "[strapi] Termine."
}

if (-not $SkipGitPush) {
    Write-Host "=== Git push GitHub ==="
    if (-not $NextOnly) { Invoke-GitPush -Dir $BackendRoot -Label "backend" }
    if (-not $StrapiOnly) { Invoke-GitPush -Dir $ProjectRoot -Label "frontend" }
}

if (-not $NextOnly) {
    Write-Host ""
    Write-Host "=== Strapi VPS ==="
    Deploy-StrapiOnVps
}

if (-not $StrapiOnly) {
    Write-Host ""
    Write-Host "=== Next.js VPS ==="
    & (Join-Path $PSScriptRoot "deploy-nextjs-vps.ps1")
}

Write-Host ""
Write-Host "Deploy termine: https://srv1603650.hstgr.cloud/admin/organisations"
