# Déploiement direct Next.js sur VPS (sans GitHub Actions)
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"
$RemoteDir = "/opt/ct/nextjs-app"
$Archive = Join-Path $env:TEMP "ct-nextjs-deploy.tgz"

Set-Location $ProjectRoot

if (-not (Test-Path (Join-Path $ProjectRoot ".next\standalone\server.js"))) {
    Write-Host ">> Build Next.js..."
    Set-Location $ProjectRoot
    npm run build | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }
} else {
    Write-Host ">> Build existant réutilisé (.next/standalone)"
}
Set-Location $ProjectRoot

$Stage = Join-Path $env:TEMP "ct-nextjs-stage"
if (Test-Path $Stage) { Remove-Item $Stage -Recurse -Force }
New-Item -ItemType Directory -Path $Stage | Out-Null

Write-Host ">> Préparation bundle standalone..."
Copy-Item -Path ".next\standalone\*" -Destination $Stage -Recurse -Force
New-Item -ItemType Directory -Path (Join-Path $Stage ".next\static") -Force | Out-Null
Copy-Item -Path ".next\static\*" -Destination (Join-Path $Stage ".next\static") -Recurse -Force
Copy-Item -Path "public\*" -Destination (Join-Path $Stage "public") -Recurse -Force

# Le build Windows embarque encore parfois des chemins absolus ; le serveur Linux ne résout pas /_next/static sans ça.
$serverJs = Join-Path $Stage "server.js"
if (Test-Path $serverJs) {
    $winRoot = [regex]::Escape($ProjectRoot)
    $content = Get-Content $serverJs -Raw -Encoding UTF8
    $content = $content -replace $winRoot, "/app"
    $content = $content -replace ($ProjectRoot -replace "\\", "\\\\"), "/app"
    [System.IO.File]::WriteAllText($serverJs, $content, [System.Text.UTF8Encoding]::new($false))
}

if (-not (Test-Path (Join-Path $Stage ".next\routes-manifest.json"))) {
    throw "routes-manifest.json manquant dans le bundle"
}

Write-Host ">> Archive..."
if (Test-Path $Archive) { Remove-Item $Archive -Force }
tar -czf $Archive -C $Stage .

Write-Host ">> Upload vers VPS..."
scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $Archive "${VpsHost}:/tmp/ct-nextjs-deploy.tgz"

Write-Host ">> Déploiement sur VPS..."
$remoteCmd = @'
bash -lc 'mkdir -p /opt/ct/nextjs-app && rm -rf /opt/ct/nextjs-app/* && tar -xzf /tmp/ct-nextjs-deploy.tgz -C /opt/ct/nextjs-app && cat > /opt/ct/docker-compose.nextjs-deploy.yml << "EOF"
services:
  nextjs:
    volumes:
      - /opt/ct/nextjs-app:/app
    environment:
      STRAPI_API_TOKEN: ${STRAPI_API_TOKEN}
EOF
cd /opt/ct && docker compose -f docker-compose.yml -f docker-compose.nextjs-deploy.yml up -d --force-recreate nextjs && sleep 8 && docker compose -f docker-compose.yml ps nextjs && docker logs ct-nextjs-1 --tail 8'
'@
ssh -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $VpsHost $remoteCmd

Write-Host ">> Terminé. Testez https://srv1603650.hstgr.cloud"
