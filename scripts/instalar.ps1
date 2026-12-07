# Compila StudyLab y abre el instalador. Tus datos NO se borran al actualizar.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

foreach ($cmd in "node", "cargo") {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Host "Falta $cmd. Ejecuta primero INSTALAR.bat de DIS (instala Node.js y Rust) y vuelve a intentar." -ForegroundColor Red
    exit 1
  }
}

Write-Host "1/3 Instalando dependencias..." -ForegroundColor Cyan
npm install --no-fund --no-audit
Write-Host "2/3 Compilando StudyLab (la primera vez tarda unos minutos)..." -ForegroundColor Cyan
npx tauri build
$setup = Get-ChildItem "src-tauri\target\release\bundle\nsis\*-setup.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $setup) { Write-Host "No se encontro el instalador." -ForegroundColor Red; exit 1 }
Write-Host "3/3 Abriendo el instalador: $($setup.Name)" -ForegroundColor Green
Start-Process $setup.FullName
