@echo off
rem Para desenvolvimento: roda a janela direto do código (Alt+C mostra/oculta).
rem Para os amigos, use o TFT-Comps.exe da página de Releases.
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo Instalando o Electron pela primeira vez, aguarde...
  call npm install
  if not exist "node_modules\electron\dist\electron.exe" node node_modules\electron\install.js
)
start "" "node_modules\electron\dist\electron.exe" .
