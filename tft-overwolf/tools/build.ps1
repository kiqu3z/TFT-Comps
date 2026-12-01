# Empacota o app em dist\tft-comp-recomendador.opk (um .zip com outra extensão).
# Uso: powershell -ExecutionPolicy Bypass -File tools\build.ps1
$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$zip = Join-Path $dist 'tft-comp-recomendador.zip'
$opk = Join-Path $dist 'tft-comp-recomendador.opk'
Remove-Item $zip, $opk -ErrorAction SilentlyContinue
$items = 'manifest.json', 'windows', 'js', 'icons' | ForEach-Object { Join-Path $root $_ }
Compress-Archive -Path $items -DestinationPath $zip
Move-Item $zip $opk
Write-Host "Gerado: $opk"
