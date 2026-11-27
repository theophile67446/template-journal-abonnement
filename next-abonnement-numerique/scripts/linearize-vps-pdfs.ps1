# Linearise les PDF d'éditions sur le VPS (Strapi + qpdf)
$ErrorActionPreference = "Stop"
$SshKey = "$env:USERPROFILE\.ssh\id_ed25519"
$VpsHost = "root@72.61.138.149"

Write-Host ">> Linearisation PDF sur Strapi (toutes les éditions)..."
$remoteCmd = 'docker exec ct-strapi-1 sh -lc "STRAPI_URL=http://127.0.0.1:1337 node /app/scripts/linearize-edition-pdfs.mjs"'

ssh -o BatchMode=yes -o StrictHostKeyChecking=no -i $SshKey $VpsHost $remoteCmd

Write-Host ">> Terminé. Testez https://srv1603650.hstgr.cloud/demo-lecteur"
