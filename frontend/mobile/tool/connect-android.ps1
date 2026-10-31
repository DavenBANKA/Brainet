param([switch]$Install, [string]$DeviceId)
$ErrorActionPreference = 'Stop'
$adbCommand = Get-Command adb -ErrorAction SilentlyContinue
$adb = if ($adbCommand) { $adbCommand.Source } else { Join-Path $env:LOCALAPPDATA 'Android/Sdk/platform-tools/adb.exe' }
if (-not (Test-Path -LiteralPath $adb)) { throw 'Installez Android SDK Platform-Tools ou ajoutez adb au PATH.' }
$devices = @(& $adb devices | Select-String '^([^\s]+)\s+device$' | ForEach-Object { $_.Matches[0].Groups[1].Value })
if ($DeviceId) {
    if ($DeviceId -notin $devices) { throw "Le téléphone $DeviceId est absent ou non autorisé." }
} else {
    if ($devices.Count -ne 1) { throw 'Connectez un seul téléphone autorisé, ou indiquez sa connexion avec -DeviceId (identifiant affiché par adb devices).' }
    $DeviceId = $devices[0]
}
foreach ($port in @(18080, 8081)) {
    & $adb -s $DeviceId reverse "tcp:$port" "tcp:$port"
    if ($LASTEXITCODE -ne 0) { throw "La redirection du port $port a échoué." }
}
if ($Install) {
    $apk = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../build/app/outputs/flutter-apk/app-debug.apk'))
    if (-not (Test-Path -LiteralPath $apk)) { throw "Compilez d'abord l'APK de test." }
    & $adb -s $DeviceId install -r $apk
    if ($LASTEXITCODE -ne 0) { throw "Installation de l'APK impossible." }
}
Write-Output 'Téléphone relié au serveur local. Gardez le câble USB et le serveur de démonstration actifs.'
