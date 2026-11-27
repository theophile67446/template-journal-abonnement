# Déploiement Strapi strapi-abonnement-numerique sur VPS
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$BackendRoot = Join-Path (Split-Path -Parent $ProjectRoot) "strapi-abonnement-numerique"
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"
$Timestamp = Get-Date -Format "yyyyMMddHHmmss"
$Archive = Join-Path $env:TEMP "ct-backend-deploy-$Timestamp.tgz"
$RemoteScript = Join-Path $env:TEMP "ct-backend-deploy-$Timestamp.sh"
$remoteDir = "/opt/ct-build/backend-$Timestamp"

if (-not (Test-Path $BackendRoot)) {
    throw "Dossier strapi-abonnement-numerique introuvable: $BackendRoot"
}

Write-Host ">> Archive strapi-abonnement-numerique..."
if (Test-Path $Archive) { Remove-Item $Archive -Force }

tar -czf $Archive `
    --exclude=node_modules `
    --exclude=.git `
    --exclude=.tmp `
    --exclude=dist `
    --exclude=.cache `
    -C $BackendRoot .

$remoteScriptBody = @"
set -e
mkdir -p $remoteDir
tar -xzf /tmp/ct-backend-deploy.tgz -C $remoteDir
rm -f /tmp/ct-backend-deploy.tgz
cd $remoteDir
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .
ln -sfn $remoteDir /opt/ct-build/backend-current
cd /opt/ct
docker compose -f docker-compose.yml up -d --no-deps --force-recreate strapi
sleep 15
docker compose -f docker-compose.yml ps strapi
docker exec ct-strapi-1 qpdf --version
docker logs ct-strapi-1 --tail 8
"@

[System.IO.File]::WriteAllText(
    $RemoteScript,
    ($remoteScriptBody -replace "`r`n", "`n" -replace "`r", "`n"),
    [System.Text.UTF8Encoding]::new($false)
)

Write-Host ">> Upload vers VPS..."
scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $Archive "${VpsHost}:/tmp/ct-backend-deploy.tgz"
scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $RemoteScript "${VpsHost}:/tmp/ct-backend-deploy.sh"

Write-Host ">> Build + redémarrage Strapi (qpdf + linearisation)..."
ssh -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $VpsHost "bash /tmp/ct-backend-deploy.sh"

Write-Host ">> Terminé."
