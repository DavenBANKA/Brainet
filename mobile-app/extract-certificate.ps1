# Script pour extraire le certificat de signature pour Play Store

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  EXTRACTION DU CERTIFICAT" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$keystorePath = "android/app/keystore/brainet-release-key.keystore"
$keystoreAlias = "brainet-key"
$outputPem = "upload_certificate.pem"
$outputDer = "upload_certificate.der"

# Verifier que le keystore existe
if (-not (Test-Path $keystorePath)) {
    Write-Host "ERREUR: Le keystore n'existe pas!" -ForegroundColor Red
    Write-Host "Executez d'abord: .\create-keystore-simple.ps1" -ForegroundColor Yellow
    exit 1
}

# Verifier que keytool existe
try {
    $null = keytool -help 2>&1
} catch {
    Write-Host "ERREUR: keytool non trouve!" -ForegroundColor Red
    Write-Host "Installez Java JDK depuis: https://www.oracle.com/java/technologies/downloads/" -ForegroundColor Yellow
    exit 1
}

Write-Host "Keystore trouve: $keystorePath" -ForegroundColor Green
Write-Host ""

# Demander le mot de passe
$password = Read-Host "Entrez le mot de passe du keystore" -AsSecureString
$pwd = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))

Write-Host ""
Write-Host "Extraction du certificat..." -ForegroundColor Cyan
Write-Host ""

# Extraire au format PEM (recommande pour Play Store)
Write-Host "1. Extraction au format PEM..." -ForegroundColor White
$commandPem = "keytool -export -rfc -keystore `"$keystorePath`" -alias `"$keystoreAlias`" -storepass `"$pwd`" -file `"$outputPem`""

try {
    Invoke-Expression $commandPem
    if (Test-Path $outputPem) {
        Write-Host "   Certificat PEM cree: $outputPem" -ForegroundColor Green
    }
} catch {
    Write-Host "   ERREUR lors de l'extraction PEM: $_" -ForegroundColor Red
}

Write-Host ""

# Extraire au format DER (alternative)
Write-Host "2. Extraction au format DER..." -ForegroundColor White
$commandDer = "keytool -export -keystore `"$keystorePath`" -alias `"$keystoreAlias`" -storepass `"$pwd`" -file `"$outputDer`""

try {
    Invoke-Expression $commandDer
    if (Test-Path $outputDer) {
        Write-Host "   Certificat DER cree: $outputDer" -ForegroundColor Green
    }
} catch {
    Write-Host "   ERREUR lors de l'extraction DER: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Afficher les empreintes
Write-Host "Empreintes du certificat:" -ForegroundColor Cyan
Write-Host ""

$commandList = "keytool -list -v -keystore `"$keystorePath`" -alias `"$keystoreAlias`" -storepass `"$pwd`""

try {
    $output = Invoke-Expression $commandList | Out-String
    
    # Extraire SHA-1
    if ($output -match "SHA1:\s*([A-F0-9:]+)") {
        $sha1 = $matches[1]
        Write-Host "SHA-1:   $sha1" -ForegroundColor Yellow
    }
    
    # Extraire SHA-256
    if ($output -match "SHA256:\s*([A-F0-9:]+)") {
        $sha256 = $matches[1]
        Write-Host "SHA-256: $sha256" -ForegroundColor Yellow
    }
    
} catch {
    Write-Host "ERREUR lors de la lecture des empreintes: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "PROCHAINES ETAPES:" -ForegroundColor Green
Write-Host ""
Write-Host "1. Allez sur: https://play.google.com/console" -ForegroundColor White
Write-Host "2. Selectionnez votre application" -ForegroundColor White
Write-Host "3. Configuration > Integrite de l'application" -ForegroundColor White
Write-Host "4. Uploadez le fichier: $outputPem" -ForegroundColor Yellow
Write-Host ""
Write-Host "Pour Firebase (notifications, Google Sign-In):" -ForegroundColor White
Write-Host "1. Allez sur: https://console.firebase.google.com/" -ForegroundColor White
Write-Host "2. Projet > Parametres > Vos applications" -ForegroundColor White
Write-Host "3. Ajoutez les empreintes SHA-1 et SHA-256 ci-dessus" -ForegroundColor White
Write-Host ""
