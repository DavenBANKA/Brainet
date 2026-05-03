# Script de génération du keystore Brainet
# Ce script crée le keystore nécessaire pour signer l'application Android

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  GÉNÉRATION DU KEYSTORE BRAINET" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier si keytool est disponible
try {
    $null = keytool -help 2>&1
} catch {
    Write-Host "ERREUR: keytool n'est pas trouvé!" -ForegroundColor Red
    Write-Host "Assurez-vous que Java JDK est installé et dans le PATH" -ForegroundColor Yellow
    Write-Host "Téléchargez Java JDK depuis: https://www.oracle.com/java/technologies/downloads/" -ForegroundColor Yellow
    exit 1
}

$keystorePath = "android/app/keystore/brainet-release-key.keystore"
$keystoreAlias = "brainet-key"

# Vérifier si le keystore existe déjà
if (Test-Path $keystorePath) {
    Write-Host "⚠️  Le keystore existe déjà à: $keystorePath" -ForegroundColor Yellow
    $response = Read-Host "Voulez-vous le remplacer? (oui/non)"
    if ($response -ne "oui") {
        Write-Host "Opération annulée." -ForegroundColor Yellow
        exit 0
    }
    Remove-Item $keystorePath -Force
}

Write-Host ""
Write-Host "📝 Informations requises pour le keystore:" -ForegroundColor Green
Write-Host "   - Mot de passe (minimum 6 caractères)" -ForegroundColor White
Write-Host "   - Prénom et nom" -ForegroundColor White
Write-Host "   - Organisation" -ForegroundColor White
Write-Host "   - Ville, État, Pays" -ForegroundColor White
Write-Host ""
Write-Host "⚠️  IMPORTANT: Notez bien le mot de passe!" -ForegroundColor Red
Write-Host "   Si vous le perdez, vous ne pourrez JAMAIS mettre à jour l'app!" -ForegroundColor Red
Write-Host ""

# Demander le mot de passe
$password = Read-Host "Entrez le mot de passe du keystore" -AsSecureString
$passwordConfirm = Read-Host "Confirmez le mot de passe" -AsSecureString

# Convertir en texte pour comparaison
$pwd1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))
$pwd2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($passwordConfirm))

if ($pwd1 -ne $pwd2) {
    Write-Host "ERREUR: Les mots de passe ne correspondent pas!" -ForegroundColor Red
    exit 1
}

if ($pwd1.Length -lt 6) {
    Write-Host "ERREUR: Le mot de passe doit contenir au moins 6 caractères!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "🔐 Génération du keystore en cours..." -ForegroundColor Cyan

# Informations par défaut
$dname = "CN=Brainet Team, OU=Development, O=Brainet, L=Lome, ST=Maritime, C=TG"

# Générer le keystore
$command = "keytool -genkey -v -keystore `"$keystorePath`" -alias `"$keystoreAlias`" -keyalg RSA -keysize 2048 -validity 9125 -storepass `"$pwd1`" -keypass `"$pwd1`" -dname `"$dname`""

try {
    Invoke-Expression $command
    
    if (Test-Path $keystorePath) {
        Write-Host ""
        Write-Host "✅ Keystore créé avec succès!" -ForegroundColor Green
        Write-Host "   Emplacement: $keystorePath" -ForegroundColor White
        Write-Host ""
        
        # Créer le fichier key.properties
        $keyPropertiesPath = "android/key.properties"
        $keyPropertiesContent = @"
storePassword=$pwd1
keyPassword=$pwd1
keyAlias=$keystoreAlias
storeFile=keystore/brainet-release-key.keystore
"@
        
        Set-Content -Path $keyPropertiesPath -Value $keyPropertiesContent -Encoding UTF8
        
        Write-Host "✅ Fichier key.properties créé!" -ForegroundColor Green
        Write-Host "   Emplacement: $keyPropertiesPath" -ForegroundColor White
        Write-Host ""
        Write-Host "⚠️  ACTIONS IMPORTANTES:" -ForegroundColor Yellow
        Write-Host "   1. Sauvegardez le keystore dans un endroit sûr" -ForegroundColor White
        Write-Host "   2. Notez le mot de passe dans un gestionnaire de mots de passe" -ForegroundColor White
        Write-Host "   3. Ajoutez key.properties au .gitignore" -ForegroundColor White
        Write-Host ""
        
        # Vérifier le keystore
        Write-Host "📋 Informations du keystore:" -ForegroundColor Cyan
        keytool -list -v -keystore $keystorePath -alias $keystoreAlias -storepass $pwd1 | Select-String "Alias name|Creation date|Valid"
        
    } else {
        Write-Host "ERREUR: Le keystore n'a pas été créé!" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "ERREUR lors de la génération: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  GÉNÉRATION TERMINÉE" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
