# Met à jour les variables SSO sur le VPS (sans rebuild complet)
# Usage: powershell -ExecutionPolicy Bypass -File scripts/update-vps-sso-env.ps1

$ErrorActionPreference = "Stop"
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"
$Timestamp = Get-Date -Format "yyyyMMddHHmmss"
$LocalSh = Join-Path $PSScriptRoot "update-vps-sso-env.sh"
$RemoteSh = "/tmp/update-vps-sso-env-$Timestamp.sh"

if (-not (Test-Path $SshKey)) {
    throw "Cle SSH introuvable: $SshKey"
}
if (-not (Test-Path $LocalSh)) {
    throw "Script introuvable: $LocalSh"
}

$unixScript = (Get-Content -Raw $LocalSh) -replace "`r`n", "`n"
$uploadSh = Join-Path $env:TEMP "update-vps-sso-env-upload-$Timestamp.sh"
[System.IO.File]::WriteAllText($uploadSh, $unixScript, [System.Text.UTF8Encoding]::new($false))

Write-Host "=== Upload script SSO env ===" -ForegroundColor Cyan
scp -o BatchMode=yes -o ConnectTimeout=30 -o StrictHostKeyChecking=no -i $SshKey $uploadSh "${VpsHost}:${RemoteSh}"

Write-Host "=== Execution sur VPS ===" -ForegroundColor Cyan
ssh -o BatchMode=yes -o ConnectTimeout=30 -o ServerAliveInterval=10 -o StrictHostKeyChecking=no -i $SshKey $VpsHost "chmod +x $RemoteSh && bash $RemoteSh"

Write-Host "=== SSO env VPS termine ===" -ForegroundColor Green
