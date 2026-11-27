# Déploiement ciblé : returnUrl CT + landing achat → /connexion
# Usage: powershell -ExecutionPolicy Bypass -File scripts/deploy-sso-returnurl-fix.ps1

$ErrorActionPreference = "Stop"
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"
$Root = Split-Path $PSScriptRoot -Parent

if (-not (Test-Path $SshKey)) {
  throw "Cle SSH introuvable: $SshKey"
}

$files = @(
  @{ Local = "$Root\next-abonnement-numerique\lib\landing-links.ts"; Remote = "/tmp/next-abonnement-numerique/lib/landing-links.ts" },
  @{ Local = "$Root\next-abonnement-numerique\lib\ct-links.ts"; Remote = "/tmp/next-abonnement-numerique/lib/ct-links.ts" },
  @{ Local = "$Root\next-abonnement-numerique\components\landing\LandingHero.tsx"; Remote = "/tmp/next-abonnement-numerique/components/landing/LandingHero.tsx" },
  @{ Local = "$Root\next-abonnement-numerique\components\landing\LandingPlans.tsx"; Remote = "/tmp/next-abonnement-numerique/components/landing/LandingPlans.tsx" },
  @{ Local = "$Root\next-abonnement-numerique\Dockerfile"; Remote = "/tmp/next-abonnement-numerique/Dockerfile" },
  @{ Local = "$Root\ct\next-journal-numerique\lib\abonnementLinks.ts"; Remote = "/tmp/next-journal-numerique/lib/abonnementLinks.ts" },
  @{ Local = "$Root\ct\next-journal-numerique\Dockerfile"; Remote = "/tmp/next-journal-numerique/Dockerfile" }
)

foreach ($f in $files) {
  if (-not (Test-Path $f.Local)) {
    throw "Fichier local introuvable: $($f.Local)"
  }
  Write-Host "SCP $($f.Local) -> $($f.Remote)"
  scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $f.Local "${VpsHost}:$($f.Remote)"
}

$RemoteScript = @'
#!/bin/bash
set -e
echo "=== Deploy returnUrl + landing login fix — $(date -Iseconds) ==="

echo "=== Build abonnement ==="
cd /tmp/next-abonnement-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .

echo "=== Build next-journal-numerique ==="
cd /tmp/next-journal-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

echo "=== Recreate nextjs + next-journal-numerique ==="
cd /opt/ct
docker compose up -d --no-deps --force-recreate nextjs next-journal-numerique
docker compose restart nginx

echo "=== Smoke ==="
curl -sI "https://srv1603650.hstgr.cloud/abonnement" | head -3
curl -sI "https://srv1603650.hstgr.cloud:444/" | head -3
echo "=== Done ==="
'@

$localSh = Join-Path $env:TEMP "deploy-returnurl-fix.sh"
$remoteSh = "/tmp/deploy-returnurl-fix.sh"
[System.IO.File]::WriteAllText($localSh, $RemoteScript)

scp -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $localSh "${VpsHost}:${remoteSh}"
ssh -o BatchMode=yes -o ConnectTimeout=30 -o ServerAliveInterval=10 -o StrictHostKeyChecking=no -i $SshKey $VpsHost "chmod +x $remoteSh && bash $remoteSh"
