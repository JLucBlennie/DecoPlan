<#
  Publie les installeurs Windows et Linux de la version de package.json dans une release GitHub.
  Prérequis : GitHub CLI (winget install GitHub.cli) puis « gh auth login ».
  Usage :
    .\scripts\publish-release.ps1
    .\scripts\publish-release.ps1 -Draft
    .\scripts\publish-release.ps1 -Notes "Correction du Gas Blender"
#>
[CmdletBinding()]
param(
    [string]$OutputDir = 'D:\Dev\releases',
    [string]$Notes,
    [switch]$Draft                          # release non publiée, à valider sur GitHub
)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)

$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$tag     = "v$version"

# Nom fixe publié -> fichier produit par le build (les liens du site en dépendent)
$assets = [ordered]@{
    'DecoPlan-windows-setup.exe' = "windows\DecoPlan_${version}_*-setup.exe"
    'DecoPlan-linux.AppImage'    = "linux\DecoPlan_${version}_*.AppImage"
    'DecoPlan-linux.deb'         = "linux\DecoPlan_${version}_*.deb"
    'DecoPlan-linux.rpm'         = "linux\DecoPlan-${version}-*.rpm"
}

# --- Contrôles préalables -------------------------------------------------
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw "GitHub CLI (gh) introuvable." }
gh auth status | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Non connecté à GitHub : lance « gh auth login »." }

git fetch --quiet origin master
if ($LASTEXITCODE -ne 0) { throw "git fetch a échoué." }
$head = git rev-parse HEAD
if ($head -ne (git rev-parse origin/master)) {
    throw "La release doit partir de master à jour (HEAD différent de origin/master)."
}
if (git status --porcelain) { throw "Modifications non commitées : la release ne correspondrait pas au code." }

$existing = gh release list --limit 200 --json tagName | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { throw "Impossible de lister les releases." }
if ($existing.tagName -contains $tag) {
    throw "La release $tag existe déjà : augmente la version dans package.json."
}

# --- Préparation des fichiers ----------------------------------------------
$stage = Join-Path $OutputDir "github\$tag"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force $stage | Out-Null

$sums  = @()
$files = @()
foreach ($name in $assets.Keys) {
    $pattern = Join-Path $OutputDir $assets[$name]
    $found = @(Get-ChildItem $pattern -ErrorAction SilentlyContinue)
    if ($found.Count -ne 1) { throw "Attendu 1 fichier pour « $pattern », trouvé $($found.Count)." }

    $dest = Join-Path $stage $name
    Copy-Item $found[0].FullName $dest
    $hash = (Get-FileHash $dest -Algorithm SHA256).Hash.ToLower()
    $sums  += "$hash  $name"
    $files += $dest
}

$sumsFile = Join-Path $stage 'SHA256SUMS.txt'
[IO.File]::WriteAllText($sumsFile, ($sums -join "`n") + "`n")   # LF, pour sha256sum -c
$files += $sumsFile

# --- Publication -------------------------------------------------------------
if (-not $Notes) { $Notes = "DecoPlan $version" }
$ghArgs = @('release', 'create', $tag) + $files +
          @('--title', "DecoPlan $version", '--notes', $Notes, '--target', $head)
if ($Draft) { $ghArgs += '--draft' }

gh @ghArgs
if ($LASTEXITCODE -ne 0) { throw "La création de la release a échoué." }
Write-Host "Release $tag créée." -ForegroundColor Green
