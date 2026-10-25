$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    dart tool/generate_icons.dart
    if ($LASTEXITCODE -ne 0) { throw 'La génération des icônes a échoué.' }
} finally {
    Pop-Location
}
