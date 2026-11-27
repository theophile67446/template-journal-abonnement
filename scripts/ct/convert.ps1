$root = "c:\app\cameroun tribune\ct\next-journal-numerique"
$targetDirs = @("components", "hooks", "lib", "contexts", "src-pages")

$files = @()
foreach ($d in $targetDirs) {
  $p = Join-Path $root $d
  if (Test-Path $p) {
    $files += Get-ChildItem -Path $p -Recurse -Include *.ts,*.tsx -File
  }
}

$totalModified = 0
foreach ($f in $files) {
  $content = [System.IO.File]::ReadAllText($f.FullName)
  $orig = $content
  $modified = $false

  if ($content -match 'from\s+["'']wouter["'']') {
    $importMatches = [regex]::Matches($content, 'import\s*\{([^}]+)\}\s*from\s*["'']wouter["''];?')
    $needsLink = $false
    $needsNav = $false
    foreach ($m in $importMatches) {
        $names = $m.Groups[1].Value -split ',' | ForEach-Object { $_.Trim() }
        foreach ($n in $names) {
            if ($n -eq 'Link') { $needsLink = $true }
            if ($n -in @('useLocation','useRoute','useRouter','Redirect')) { $needsNav = $true }
        }
    }
    $content = [regex]::Replace($content, 'import\s*\{[^}]+\}\s*from\s*["'']wouter["''];?\s*\r?\n?', '')
    $newImports = ""
    if ($needsLink) { $newImports += "import Link from `"next/link`";`n" }
    if ($needsNav)  { $newImports += "import { useRouter, usePathname, useParams } from `"next/navigation`";`n" }

    if ($content -match '^("use client";?\r?\n)') {
      $content = $content -replace '^("use client";?\r?\n)', "`$1$newImports"
    } else {
      $content = $newImports + $content
    }
    $modified = $true
  }

  if ($content -match 'useLocation\s*\(\s*\)') {
    $content = [regex]::Replace($content, 'const\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*useLocation\(\s*\);', 'const $1 = usePathname() ?? "/"; const router = useRouter(); const $2 = (href: string) => router.push(href);')
    $content = [regex]::Replace($content, 'const\s+(\w+)\s*=\s*useLocation\(\s*\);', 'const $1 = usePathname() ?? "/";')
    $modified = $true
  }

  if ($content -match 'useRoute\s*\(') {
    $content = [regex]::Replace($content, 'const\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*useRoute\([^)]*\);', 'const $2 = useParams() as any; const $1 = !!$2;')
    $content = [regex]::Replace($content, 'const\s*\[\s*(\w+)\s*\]\s*=\s*useRoute\([^)]*\);', 'const $1Params = useParams() as any;')
    $modified = $true
  }

  $isHooksDir = $f.FullName -like "*\hooks\*"
  $isContextsDir = $f.FullName -like "*\contexts\*"
  $isComponentsDir = $f.FullName -like "*\components\*"
  $isPagesDir = $f.FullName -like "*\src-pages\*"
  $isLibDir = $f.FullName -like "*\lib\*"

  $needsUseClient = $false
  if ($isHooksDir -or $isContextsDir -or $isComponentsDir -or $isPagesDir) {
    $needsUseClient = $true
  }
  if ($isLibDir) {
    if ($content -match '\buseState\b|\buseEffect\b|\buseRef\b|\buseMemo\b|\buseCallback\b|\buseContext\b') {
      $needsUseClient = $true
    }
  }

  if ($needsUseClient -and ($content -notmatch '^\s*["'']use client["'']')) {
    $content = "`"use client`";`n`n" + $content
    $modified = $true
  }

  if ($modified -and $content -ne $orig) {
    [System.IO.File]::WriteAllText($f.FullName, $content)
    $totalModified++
    Write-Host "Modified: $($f.FullName)"
  }
}

Write-Host "Total files modified: $totalModified"

$remaining = Get-ChildItem -Path $root -Recurse -Include *.ts,*.tsx | Select-String 'from\s+["'']wouter["'']'
if ($remaining) {
    Write-Host "`nRemaining wouter imports found:"
    $remaining | ForEach-Object { Write-Host "$($_.Path):$($_.LineNumber): $($_.Line.Trim())" }
} else {
    Write-Host "`nNo remaining 'from `"wouter`"' imports found."
}
