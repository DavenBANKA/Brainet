# Script simplifie pour creer le keystore Brainet

Write-Host "Generation du keystore Brainet..." -ForegroundColor Cyan
Write-Host ""

# Verifier si keytool existe
try {
    $null = keytool -help 2>&1
} catch {
    Write-Host "ERREUR: keytool non trouve!" -ForegroundColor Red
    Write-Host "Installez Java JDK depuis: https://www.oracle.com/java/technologies/downloads/" -ForegroundColor Yellow
    exit 1
}

$keystorePath = "android/app/keystore/brainet-release-key.keystore"
$keystoreAlias = "brainet-key"

# Verifier si le keystore existe deja
if (Test-Path $keystorePath) {
    Write-Host "Le keystore existe deja!" -ForegroundColor Yellow
    $response = Read-Host "Voulez-vous le remplacer? (oui/non)"
    if ($response -ne "oui") {
        Write-Host "Operation annulee." -ForegroundColor Yellow
        exit 0
    }
    Remove-Item $keystorePath -Force
}

Write-Host ""
Write-Host "IMPORTANT: Notez bien le mot de passe!" -ForegroundColor Red
Write-Host "Si vous le perdez, vous ne pourrez JAMAIS mettre a jour l'app!" -ForegroundColor Red
Write-Host ""

# Demander le mot de passe
$password = Read-Host "Entrez le mot de passe du keystore (min 6 caracteres)"

if ($password.Length -lt 6) {
    Write-Host "ERREUR: Le mot de passe doit contenir au moins 6 caracteres!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Generation du keystore en cours..." -ForegroundColor Cyan

# Informations par defaut
$dname = "CN=Brainet Team, OU=Development, O=Brainet, L=Lome, ST=Maritime, C=TG"

# Generer le keystore
$command = "keytool -genkey -v -keystore `"$keystorePath`" -alias `"$keystoreAlias`" -keyalg RSA -keysize 2048 -validity 9125 -storepass `"$password`" -keypass `"$password`" -dname `"$dname`""

try {
    Invoke-Expression $command
    
    if (Test-Path $keystorePath) {
        Write-Host ""
        Write-Host "Keystore cree avec succes!" -ForegroundColor Green
        Write-Host "Emplacement: $keystorePath" -ForegroundColor White
        Write-Host ""
        
        # Creer le fichier key.properties
        $keyPropertiesPath = "android/key.properties"
        $keyPropertiesContent = @"
storePassword=$password
keyPassword=$password
keyAlias=$keystoreAlias
storeFile=app/keystore/brainet-release-key.keystore
"@
        
        Set-Content -Path $keyPropertiesPath -Value $keyPropertiesContent -Encoding UTF8
        
        Write-Host "Fichier key.properties cree!" -ForegroundColor Green
        Write-Host "Emplacement: $keyPropertiesPath" -ForegroundColor White
        Write-Host ""
        Write-Host "ACTIONS IMPORTANTES:" -ForegroundColor Yellow
        Write-Host "1. Sauvegardez le keystore dans un endroit sur" -ForegroundColor White
        Write-Host "2. Notez le mot de passe: $password" -ForegroundColor White
        Write-Host ""
        
    } else {
        Write-Host "ERREUR: Le keystore n'a pas ete cree!" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "ERREUR lors de la generation: $_" -ForegroundColor Red
    exit 1
}

Write-Host "Generation terminee!" -ForegroundColor Cyan
