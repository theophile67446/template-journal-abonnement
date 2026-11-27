# git add . + commit + push for all local repos
# Usage: powershell -ExecutionPolicy Bypass -File scripts/git-push-all.ps1 -Message "your message"

param(
    [string]$Message = "feat(sync): SSO landing favoris hub abonne docs E2E"
)

$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $PSScriptRoot

$repos = @(
    @{ Path = Join-Path $Root "strapi-abonnement-numerique"; Label = "strapi-abonnement-numerique" },
    @{ Path = Join-Path $Root "next-abonnement-numerique"; Label = "abonnement" },
    @{ Path = Join-Path $Root "strapi-journal-numerique"; Label = "strapi-journal-numerique" },
    @{ Path = Join-Path $Root "next-journal-numerique"; Label = "next-journal-numerique" },
    @{ Path = Join-Path $Root "react-dashboard-journal-numerique"; Label = "react-dashboard-journal-numerique" },
    @{ Path = Join-Path $Root "expo-abonnement-numerique"; Label = "expo-abonnement-numerique" }
)

$failed = @()

foreach ($repo in $repos) {
    $dir = $repo.Path
    $label = $repo.Label
    Write-Host ""
    Write-Host "=== $label ===" -ForegroundColor Cyan

    if (-not (Test-Path (Join-Path $dir ".git"))) {
        Write-Warning "No git repo: $dir"
        continue
    }

    Push-Location $dir
    try {
        git status -sb
        $status = git status --porcelain
        if ([string]::IsNullOrWhiteSpace($status)) {
            Write-Host "Nothing to commit, push only." -ForegroundColor Yellow
        } else {
            git add .
            if ($LASTEXITCODE -ne 0) { throw "git add failed" }
            git commit -m $Message
            if ($LASTEXITCODE -ne 0) {
                Write-Warning "git commit failed for $label"
            }
        }
        git push origin main
        if ($LASTEXITCODE -ne 0) {
            $failed += $label
            Write-Warning "git push failed for $label"
        } else {
            Write-Host "Push OK: $label" -ForegroundColor Green
        }
    } catch {
        $failed += $label
        Write-Warning "Error $label : $_"
    } finally {
        Pop-Location
    }
}

if ($failed.Count -gt 0) {
    Write-Host ""
    Write-Host "Failed repos: $($failed -join ', ')" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "All repos pushed to GitHub." -ForegroundColor Green
