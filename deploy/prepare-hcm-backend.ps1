param(
    [switch] $SkipComposer,
    [switch] $Force
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $repoRoot 'backend'
$output = Join-Path $PSScriptRoot 'hcm-backend'

if (Test-Path -LiteralPath $output) {
    if (-not $Force) {
        throw "Folder paket sudah ada: $output. Pakai -Force untuk mengganti hasil paket tersebut."
    }
    $resolvedOutput = (Resolve-Path -LiteralPath $output).Path
    if ($resolvedOutput -ne $output) { throw "Target paket tidak sesuai: $resolvedOutput" }
    Remove-Item -LiteralPath $resolvedOutput -Recurse -Force
}

New-Item -ItemType Directory -Path $output | Out-Null

foreach ($directory in @('app', 'bootstrap', 'config', 'routes')) {
    Copy-Item -LiteralPath (Join-Path $backend $directory) -Destination $output -Recurse
}

New-Item -ItemType Directory -Path (Join-Path $output 'database/migrations') -Force | Out-Null
Copy-Item -Path (Join-Path $backend 'database/migrations/*') -Destination (Join-Path $output 'database/migrations') -Recurse
New-Item -ItemType Directory -Path (Join-Path $output 'resources/views') -Force | Out-Null
Copy-Item -Path (Join-Path $backend 'resources/views/*') -Destination (Join-Path $output 'resources/views') -Recurse

New-Item -ItemType Directory -Path (Join-Path $output 'public/assets') -Force | Out-Null
foreach ($file in @('index.php', '.htaccess', 'favicon.ico', 'robots.txt')) {
    $source = Join-Path $backend "public/$file"
    if (Test-Path -LiteralPath $source) {
        Copy-Item -LiteralPath $source -Destination (Join-Path $output "public/$file")
    }
}
foreach ($file in @('kop-laporan.jpg', 'ttd-stampel.jpg', 'footer-laporan.png')) {
    Copy-Item -LiteralPath (Join-Path $backend "public/assets/$file") -Destination (Join-Path $output "public/assets/$file")
}

foreach ($file in @('artisan', 'composer.json', 'composer.lock', '.env.production.example')) {
    Copy-Item -LiteralPath (Join-Path $backend $file) -Destination (Join-Path $output $file)
}

# Laravel needs these writable paths. User files and local caches are not copied.
foreach ($directory in @(
    'bootstrap/cache',
    'storage/app/private',
    'storage/app/public',
    'storage/framework/cache/data',
    'storage/framework/sessions',
    'storage/framework/testing',
    'storage/framework/views',
    'storage/logs'
)) {
    $runtimeDirectory = Join-Path $output $directory
    New-Item -ItemType Directory -Path $runtimeDirectory -Force | Out-Null
    [IO.File]::WriteAllText((Join-Path $runtimeDirectory '.gitignore'), "*`r`n!.gitignore`r`n")
}

$queueUnit = Join-Path $backend 'deploy/tekber-hcm-queue.service.example'
New-Item -ItemType Directory -Path (Join-Path $output 'deploy') -Force | Out-Null
Copy-Item -LiteralPath $queueUnit -Destination (Join-Path $output 'deploy/tekber-hcm-queue.service.example')

if (-not $SkipComposer) {
    # Reuse the local Composer cache if present, then let Composer remove dev packages.
    # On a clean machine Composer will install from composer.lock as usual.
    $localVendor = Join-Path $backend 'vendor'
    if (Test-Path -LiteralPath $localVendor) {
        Copy-Item -LiteralPath $localVendor -Destination (Join-Path $output 'vendor') -Recurse
    }
    $composerPath = 'C:\ProgramData\ComposerSetup\bin\composer.bat'
    if (Test-Path -LiteralPath $composerPath) {
        & $composerPath install --working-dir=$output --no-dev --prefer-dist --no-interaction --optimize-autoloader
    } else {
        $composer = Get-Command composer -ErrorAction SilentlyContinue
        if (-not $composer) {
            throw 'Composer tidak ditemukan. Jalankan script lagi setelah memasang Composer, atau gunakan -SkipComposer lalu pasang dependency di VPS.'
        }
        & $composer.Source install --working-dir=$output --no-dev --prefer-dist --no-interaction --optimize-autoloader
    }
    if ($LASTEXITCODE -ne 0) { throw "composer install gagal dengan exit code $LASTEXITCODE" }
}

Write-Host "Paket backend siap: $output"
Write-Host 'Jangan salin .env lokal. Buat .env produksi dari .env.production.example di VPS.'
if ($SkipComposer) {
    Write-Host 'Vendor belum dipasang. Di VPS jalankan: composer install --no-dev --prefer-dist --no-interaction --optimize-autoloader'
}
