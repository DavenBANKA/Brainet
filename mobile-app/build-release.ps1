# Script de build release pour Android (AAB signé)
# Ce script génère un Android App Bundle prêt pour le Play Store

param(
    [switch]$APK,
    [switch]$AAB = $true,
    [switch]$Both
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  BUILD RELEASE BRAINET ANDROID" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier que nous sommes dans le bon dossier
if (-not (Test-Path "capacitor.config.ts")) {
    Write-Host "ERREUR: Ce script doit être exécuté depuis le dossier mobile-app/" -ForegroundColor Red
    exit 1
}

# Vérifier que le keystore existe
$keystorePath = "android/app/keystore/brainet-release-key.keystore"
if (-not (Test-Path $keystorePath)) {
    Write-Host "ERREUR: Le keystore n'existe pas!" -ForegroundColor Red
    Write-Host "Exécutez d'abord: .\generate-keystore.ps1" -ForegroundColor Yellow
    exit 1
}

# Vérifier que key.properties existe
$keyPropertiesPath = "android/key.properties"
if (-not (Test-Path $keyPropertiesPath)) {
    Write-Host "ERREUR: Le fichier key.properties n'existe pas!" -ForegroundColor Red
    Write-Host "Exécutez d'abord: .\generate-keystore.ps1" -ForegroundColor Yellow
    exit 1
}

# Vérifier google-services.json
$googleServicesPath = "android/app/google-services.json"
if (-not (Test-Path $googleServicesPath)) {
    Write-Host "⚠️  ATTENTION: google-services.json n'existe pas!" -ForegroundColor Yellow
    Write-Host "   Les notifications push ne fonctionneront pas." -ForegroundColor Yellow
    Write-Host "   Consultez: android/app/GOOGLE_SERVICES_SETUP.md" -ForegroundColor Yellow
    Write-Host ""
    $response = Read-Host "Continuer quand même? (oui/non)"
    if ($response -ne "oui") {
        exit 0
    }
}

Write-Host "📦 Étape 1/5: Nettoyage des builds précédents..." -ForegroundColor Cyan
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
}
if (Test-Path "android/app/build") {
    Remove-Item -Recurse -Force "android/app/build"
}

Write-Host "✅ Nettoyage terminé" -ForegroundColor Green
Write-Host ""

Write-Host "🔨 Étape 2/5: Installation des dépendances..." -ForegroundColor Cyan
npm install --silent
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERREUR lors de l'installation des dépendances" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Dépendances installées" -ForegroundColor Green
Write-Host ""

Write-Host "⚡ Étape 3/5: Build du frontend..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERREUR lors du build du frontend" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Frontend buildé" -ForegroundColor Green
Write-Host ""

Write-Host "📱 Étape 4/5: Synchronisation avec Capacitor..." -ForegroundColor Cyan
npx cap sync android
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERREUR lors de la synchronisation Capacitor" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Synchronisation terminée" -ForegroundColor Green
Write-Host ""

Write-Host "🔐 Étape 5/5: Build et signature..." -ForegroundColor Cyan

# Déterminer ce qu'on doit builder
$buildAAB = $AAB -or $Both
$buildAPK = $APK -or $Both

if (-not $buildAAB -and -not $buildAPK) {
    $buildAAB = $true  # Par défaut, on build l'AAB
}

# Aller dans le dossier android
Push-Location android

try {
    if ($buildAAB) {
        Write-Host "   📦 Génération de l'Android App Bundle (AAB)..." -ForegroundColor White
        .\gradlew bundleRelease
        if ($LASTEXITCODE -ne 0) {
            Write-Host "ERREUR lors de la génération de l'AAB" -ForegroundColor Red
            Pop-Location
            exit 1
        }
        
        $aabPath = "app/build/outputs/bundle/release/app-release.aab"
        if (Test-Path $aabPath) {
            $aabSize = (Get-Item $aabPath).Length / 1MB
            Write-Host "   ✅ AAB généré: $aabPath" -ForegroundColor Green
            Write-Host "   📊 Taille: $([math]::Round($aabSize, 2)) MB" -ForegroundColor White
            
            # Copier dans le dossier de sortie
            $outputDir = "../output"
            if (-not (Test-Path $outputDir)) {
                New-Item -ItemType Directory -Path $outputDir | Out-Null
            }
            Copy-Item $aabPath "$outputDir/brainet-release.aab" -Force
            Write-Host "   📁 Copié vers: output/brainet-release.aab" -ForegroundColor White
        }
    }
    
    if ($buildAPK) {
        Write-Host "   📦 Génération de l'APK signé..." -ForegroundColor White
        .\gradlew assembleRelease
        if ($LASTEXITCODE -ne 0) {
            Write-Host "ERREUR lors de la génération de l'APK" -ForegroundColor Red
            Pop-Location
            exit 1
        }
        
        $apkPath = "app/build/outputs/apk/release/app-release.apk"
        if (Test-Path $apkPath) {
            $apkSize = (Get-Item $apkPath).Length / 1MB
            Write-Host "   ✅ APK généré: $apkPath" -ForegroundColor Green
            Write-Host "   📊 Taille: $([math]::Round($apkSize, 2)) MB" -ForegroundColor White
            
            # Copier dans le dossier de sortie
            $outputDir = "../output"
            if (-not (Test-Path $outputDir)) {
                New-Item -ItemType Directory -Path $outputDir | Out-Null
            }
            Copy-Item $apkPath "$outputDir/brainet-release.apk" -Force
            Write-Host "   📁 Copié vers: output/brainet-release.apk" -ForegroundColor White
        }
    }
    
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  BUILD TERMINÉ AVEC SUCCÈS!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

if ($buildAAB) {
    Write-Host "📦 Android App Bundle (AAB):" -ForegroundColor Cyan
    Write-Host "   Fichier: output/brainet-release.aab" -ForegroundColor White
    Write-Host "   Usage: À uploader sur Google Play Console" -ForegroundColor White
    Write-Host ""
}

if ($buildAPK) {
    Write-Host "📦 APK signé:" -ForegroundColor Cyan
    Write-Host "   Fichier: output/brainet-release.apk" -ForegroundColor White
    Write-Host "   Usage: Distribution directe ou test" -ForegroundColor White
    Write-Host ""
}

Write-Host "📋 Prochaines étapes:" -ForegroundColor Yellow
Write-Host "   1. Testez l'application sur un appareil réel" -ForegroundColor White
Write-Host "   2. Allez sur: https://play.google.com/console" -ForegroundColor White
Write-Host "   3. Créez une nouvelle version" -ForegroundColor White
Write-Host "   4. Uploadez le fichier AAB" -ForegroundColor White
Write-Host "   5. Remplissez les informations requises" -ForegroundColor White
Write-Host "   6. Soumettez pour révision" -ForegroundColor White
Write-Host ""
