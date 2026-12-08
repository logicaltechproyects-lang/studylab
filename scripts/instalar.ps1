# Prueba, compila e instala StudyLab. Tus datos NO se borran al actualizar.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

foreach ($cmd in "node", "cargo") {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Host "Falta $cmd. Ejecuta primero INSTALAR.bat de DIS (instala Node.js y Rust) y vuelve a intentar." -ForegroundColor Red
    exit 1
  }
}

Write-Host "1/5 Instalando dependencias..." -ForegroundColor Cyan
npm install --no-fund --no-audit

Write-Host "2/5 Probando la app (lecciones, cerebro, ingles y la app completa en Chrome)..." -ForegroundColor Cyan
npm test
if ($LASTEXITCODE -ne 0) { Write-Host "Alguna prueba fallo. No se instala una version con errores." -ForegroundColor Red; exit 1 }

Write-Host "3/5 Compilando StudyLab (la primera vez tarda unos minutos)..." -ForegroundColor Cyan
npx tauri build
$setup = Get-ChildItem "src-tauri\target\release\bundle\nsis\*-setup.exe" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $setup) { Write-Host "No se encontro el instalador." -ForegroundColor Red; exit 1 }

Write-Host "4/5 Instalando $($setup.Name)..." -ForegroundColor Cyan
Get-Process studylab -ErrorAction SilentlyContinue | Stop-Process   # cerrar la app si estaba abierta
Start-Process $setup.FullName -ArgumentList "/S" -Wait

Write-Host "5/5 Creando los accesos del Escritorio y del menu Inicio..." -ForegroundColor Cyan
& "$PSScriptRoot\accesos.ps1"
Write-Host "Listo. Abre StudyLab desde el Escritorio o el menu Inicio." -ForegroundColor Green
