# Crea (o rehace) los accesos de StudyLab en el Escritorio y en el menu Inicio, con el logo de la app.
$exe = Join-Path $env:LOCALAPPDATA "StudyLab\studylab.exe"
if (-not (Test-Path $exe)) { Write-Host "StudyLab no esta instalado en $exe" -ForegroundColor Red; exit 1 }

# Si se instalo desde otra app (por ejemplo Claude), Windows guarda el programa en una carpeta
# aparte dentro de AppData\Local\Packages. Los accesos apuntan a la copia fisica mas reciente,
# para que el Escritorio y el menu Inicio abran siempre la misma version.
$virt = Get-ChildItem "$env:LOCALAPPDATA\Packages\*\LocalCache\Local\StudyLab\studylab.exe" -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if ($virt -and $virt.LastWriteTime -ge (Get-Item $exe).LastWriteTime) { $exe = $virt.FullName }
Write-Host "  Programa: $exe"

$places = @(
  [Environment]::GetFolderPath("Desktop"),
  (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs")
)
$shell = New-Object -ComObject WScript.Shell
foreach ($dir in $places) {
  $lnk = $shell.CreateShortcut((Join-Path $dir "StudyLab.lnk"))
  $lnk.TargetPath = $exe
  $lnk.WorkingDirectory = Split-Path $exe
  $lnk.IconLocation = "$exe,0"
  $lnk.Description = "StudyLab - aprende tecnologia para trabajar"
  $lnk.Save()
  Write-Host "  Acceso creado en $dir"
}
