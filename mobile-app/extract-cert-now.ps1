# Script pour extraire le certificat immediatement

Write-Host "Extraction du certificat..." -ForegroundColor Cyan
Write-Host ""

# Trouver keytool
$javaPath = (Get-Command java -ErrorAction SilentlyContinue).Source
$javaHome = Split-Path (Split-Path $javaPath)
$keytoolPath = Join-Path $javaHome "bin\keytool.exe"

if (-not (Test-Path $keytoolPath)) {
    $keytoolPath = Join-Path (Split-Path $javaPath) "keytool.exe"
}

if (-not (Test-Path $keytoolPath)) {
    $possiblePaths = @(
        "C:\Program Files\Java\jdk-*\bin\keytool.exe",
        "C:\Program Files\Java\jre-*\bin\keytool.exe"
    )
    
    foreach ($pattern in $possiblePaths) {
        $found = Get-ChildItem $pattern -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($found) {
            $keytoolPath = $found.FullName
            break
        }
    }
}

# Parametres
$keystorePath = "android/app/keystore/brainet-release-key.keystore"
$keystoreAlias = "brainet-key"
$password = "Brainet2026!"
$outputPem = "upload_certificate.pem"

# Verifier que le keystore existe
if (-not (Test-Path $keystorePath)) {
    Write-Host "ERREUR: Le keystore n'existe pas!" -ForegroundColor Red
    exit 1
}

Write-Host "Extraction du certificat PEM..." -ForegroundColor White

# Extraire le certificat
& $keytoolPath -export -rfc -keystore $keystorePath -alias $keystoreAlias -storepass $password -file $outputPem

if (Test-Path $outputPem) {
    Write-Host ""
    Write-Host "Certificat cree avec succes!" -ForegroundColor Green
    Write-Host "Fichier: $outputPem" -ForegroundColor Yellow
    Write-Host ""
    
    # Afficher les empreintes
    Write-Host "Empreintes du certificat:" -ForegroundColor Cyan
    & $keytoolPath -list -v -keystore $keystorePath -alias $keystoreAlias -storepass $password | Select-String "SHA1:|SHA256:"
    
    Write-Host ""
    Write-Host "PROCHAINES ETAPES:" -ForegroundColor Green
    Write-Host "1. Allez sur: https://play.google.com/console" -ForegroundColor White
    Write-Host "2. Configuration > Integrite de l'application" -ForegroundColor White
    Write-Host "3. Uploadez le fichier: $outputPem" -ForegroundColor Yellow
    Write-Host ""
    
} else {
    Write-Host "ERREUR: Le certificat n'a pas ete cree!" -ForegroundColor Red
    exit 1
}
