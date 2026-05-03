# Script PowerShell pour générer le fichier AAB (Android App Bundle)
# Ce fichier est nécessaire pour publier sur le Google Play Store

Write-Host "🚀 Génération du fichier AAB pour Brainet" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host ""

# Étape 1: Trouver Java
Write-Host "1️⃣ Recherche de Java..." -ForegroundColor Yellow

# Chercher Java dans les emplacements courants
$javaPaths = @(
    "C:\Program Files\Java\jdk-23",
    "C:\Program Files\Java\jdk-21",
    "C:\Program Files\Java\jdk-17",
    "C:\Program Files\Java\jdk-11",
    "C:\Program Files\OpenJDK\jdk-23",
    "C:\Program Files\OpenJDK\jdk-21",
    "C:\Program Files\OpenJDK\jdk-17",
    "C:\Program Files\OpenJDK\jdk-11"
)

$javaHome = $null
foreach ($path in $javaPaths) {
    if (Test-Path $path) {
        $javaHome = $path
        break
    }
}

# Si pas trouvé, chercher via where.exe
if (-not $javaHome) {
    $javaExe = (Get-Command java -ErrorAction SilentlyContinue).Source
    if ($javaExe) {
        # Remonter de bin/java.exe vers le dossier JDK
        $javaHome = Split-Path (Split-Path $javaExe -Parent) -Parent
    }
}

if (-not $javaHome) {
    Write-Host "   ❌ Java non trouvé!" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Installez Java JDK 17 ou supérieur:" -ForegroundColor Yellow
    Write-Host "   https://www.oracle.com/java/technologies/downloads/" -ForegroundColor Cyan
    Write-Host ""
    exit 1
}

Write-Host "   ✅ Java trouvé: $javaHome" -ForegroundColor Green
Write-Host ""

# Étape 2: Configurer JAVA_HOME
Write-Host "2️⃣ Configuration de JAVA_HOME..." -ForegroundColor Yellow
$env:JAVA_HOME = $javaHome
Write-Host "   ✅ JAVA_HOME = $env:JAVA_HOME" -ForegroundColor Green
Write-Host ""

# Étape 3: Vérifier le keystore
Write-Host "3️⃣ Vérification du keystore..." -ForegroundColor Yellow
$keystorePath = "android\app\keystore\brainet-release-key.keystore"
if (Test-Path $keystorePath) {
    Write-Host "   ✅ Keystore trouvé: $keystorePath" -ForegroundColor Green
} else {
    Write-Host "   ❌ Keystore non trouvé!" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Générez d'abord le keystore avec:" -ForegroundColor Yellow
    Write-Host "   .\generate-keystore.ps1" -ForegroundColor Cyan
    Write-Host ""
    exit 1
}
Write-Host ""

# Étape 4: Vérifier key.properties
Write-Host "4️⃣ Vérification de key.properties..." -ForegroundColor Yellow
$keyPropsPath = "android\key.properties"
if (Test-Path $keyPropsPath) {
    Write-Host "   ✅ key.properties trouvé" -ForegroundColor Green
} else {
    Write-Host "   ❌ key.properties non trouvé!" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Créez le fichier android/key.properties avec:" -ForegroundColor Yellow
    Write-Host "   storePassword=VotreMotDePasse" -ForegroundColor Cyan
    Write-Host "   keyPassword=VotreMotDePasse" -ForegroundColor Cyan
    Write-Host "   keyAlias=brainet-key" -ForegroundColor Cyan
    Write-Host "   storeFile=app/keystore/brainet-release-key.keystore" -ForegroundColor Cyan
    Write-Host ""
    exit 1
}
Write-Host ""

# Étape 5: Nettoyer les builds précédents
Write-Host "5️⃣ Nettoyage des builds précédents..." -ForegroundColor Yellow
Set-Location android
& .\gradlew clean
if ($LASTEXITCODE -ne 0) {
    Write-Host "   ⚠️  Erreur lors du nettoyage (non bloquant)" -ForegroundColor Yellow
}
Write-Host "   ✅ Nettoyage terminé" -ForegroundColor Green
Write-Host ""

# Étape 6: Générer le AAB
Write-Host "6️⃣ Génération du fichier AAB..." -ForegroundColor Yellow
Write-Host "   ⏳ Cela peut prendre plusieurs minutes..." -ForegroundColor Cyan
Write-Host ""

& .\gradlew bundleRelease

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
    Write-Host "✅ AAB généré avec succès!" -ForegroundColor Green
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
    Write-Host ""
    
    $aabPath = "app\build\outputs\bundle\release\app-release.aab"
    if (Test-Path $aabPath) {
        $aabSize = (Get-Item $aabPath).Length / 1MB
        Write-Host "📦 Fichier AAB:" -ForegroundColor Cyan
        Write-Host "   Chemin: mobile-app\android\$aabPath" -ForegroundColor White
        Write-Host "   Taille: $([math]::Round($aabSize, 2)) MB" -ForegroundColor White
        Write-Host ""
        
        Write-Host "📤 Prochaines étapes:" -ForegroundColor Yellow
        Write-Host "   1. Allez sur https://play.google.com/console" -ForegroundColor White
        Write-Host "   2. Créez une nouvelle application" -ForegroundColor White
        Write-Host "   3. Uploadez le fichier AAB" -ForegroundColor White
        Write-Host "   4. Remplissez les informations de l'app" -ForegroundColor White
        Write-Host "   5. Soumettez pour révision" -ForegroundColor White
        Write-Host ""
        
        # Copier le AAB dans le dossier racine pour faciliter l'accès
        $destPath = "..\Brainet-release.aab"
        Copy-Item $aabPath $destPath -Force
        Write-Host "✅ AAB copié vers: mobile-app\Brainet-release.aab" -ForegroundColor Green
        Write-Host ""
    }
} else {
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Red
    Write-Host "❌ Erreur lors de la génération du AAB" -ForegroundColor Red
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Vérifiez:" -ForegroundColor Yellow
    Write-Host "   1. Java JDK est bien installé" -ForegroundColor White
    Write-Host "   2. Le keystore existe et est valide" -ForegroundColor White
    Write-Host "   3. key.properties contient les bonnes informations" -ForegroundColor White
    Write-Host "   4. Les logs d'erreur ci-dessus" -ForegroundColor White
    Write-Host ""
    Set-Location ..
    exit 1
}

Set-Location ..

Write-Host "🎉 Terminé!" -ForegroundColor Green
Write-Host ""
