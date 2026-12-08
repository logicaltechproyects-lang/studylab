# Crea (o rehace) los accesos de StudyLab en el Escritorio y en el menu Inicio, con el logo de la app.
$exe = Join-Path $env:LOCALAPPDATA "StudyLab\studylab.exe"
if (-not (Test-Path $exe)) { Write-Host "StudyLab no esta instalado en $exe" -ForegroundColor Red; exit 1 }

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
