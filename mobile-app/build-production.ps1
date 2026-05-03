# Script de build production complet
# Ce script effectue toutes les vérifications et génère les builds pour production

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  BRAINET - BUILD PRODUCTION" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Fonction pour vérifier une condition
function Test-Requirement {
    param(
        [string]$Name,
        [scriptblock]$Test,
        [string]$ErrorMessage,
        [string]$FixCommand = ""
    )
    
    Write-Host "🔍 Vérification: $Name..." -NoNewline
    
    if (& $Test) {
        Write-Host " ✅" -ForegroundColor Green
        return $true
    } else {
        Write-Host " ❌" -ForegroundColor Red
        Write-Host "   $ErrorMessage" -ForegroundColor Yellow
        if ($FixCommand) {
            Write-Host "   Commande: $FixCommand" -ForegroundColor Cyan
        }
        return $false
    }
}

Write-Host "📋 VÉRIFICATIONS PRÉALABLES" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""

$allChecksPass = $true

# Vérifier Node.js
$allChecksPass = $allChecksPass -and (Test-Requirement `
    -Name "Node.js installé" `
    -Test { $null -ne (Get-Command node -ErrorAction SilentlyContinue) } `
    -ErrorMessage "Node.js n'est pas installé" `
    -FixCommand "Téléchargez depuis: https://nodejs.org/")

# Vérifier npm
$allChecksPass = $allChecksPass -and (Test-Requirement `
    -Name "npm installé" `
    -Test { $null -ne (Get-Command npm -ErrorAction SilentlyContinue) } `
    -ErrorMessage "npm n'est pas installé")

# Vérifier Java
$allChecksPass = $allChecksPass -and (Test-Requirement `
    -Name "Java JDK installé" `
    -Test { $null -ne (Get-Command java -ErrorAction SilentlyContinue) } `
    -ErrorMessage "Java JDK n'est pas installé" `
    -FixCommand "Téléchargez depuis: https://www.oracle.com/java/technologies/downloads/")

# Vérifier le dossier
$allChecksPass = $allChecksPass -and (Test-Requirement `
    -Name "Dossier mobile-app" `
    -Test { Test-Path "capacitor.config.ts" } `
    -ErrorMessage "Ce script doit être exécuté depuis mobile-app/")

# Vérifier le keystore
$allChecksPass = $allChecksPass -and (Test-Requirement `
    -Name "Keystore de signature" `
    -Test { Test-Path "android/app/keystore/brainet-release-key.keystore" } `
    -ErrorMessage "Le keystore n'existe pas" `
    -FixCommand ".\generate-keystore.ps1")

# Vérifier key.properties
$allChecksPass = $allChecksPass -and (Test-Requirement `
    -Name "Fichier key.properties" `
    -Test { Test-Path "android/key.properties" } `
    -ErrorMessage "Le fichier key.properties n'existe pas" `
    -FixCommand ".\generate-keystore.ps1")

# Vérifier google-services.json (warning seulement)
$hasGoogleServices = Test-Path "android/app/google-services.json"
if (-not $hasGoogleServices) {
    Write-Host "⚠️  Avertissement: google-services.json manquant" -ForegroundColor Yellow
    Write-Host "   Les notifications push ne fonctionneront pas" -ForegroundColor Yellow
    Write-Host "   Consultez: android/app/GOOGLE_SERVICES_SETUP.md" -ForegroundColor Cyan
    Write-Host ""
}

# Vérifier package.json
$allChecksPass = $allChecksPass -and (Test-Requirement `
    -Name "Fichier package.json" `
    -Test { Test-Path "package.json" } `
    -ErrorMessage "package.json introuvable")

Write-Host ""

if (-not $allChecksPass) {
    Write-Host "❌ Certaines vérifications ont échoué!" -ForegroundColor Red
    Write-Host "   Corrigez les erreurs ci-dessus avant de continuer." -ForegroundColor Yellow
    Write-Host ""
    exit 1
}

Write-Host "✅ Toutes les vérifications sont passées!" -ForegroundColor Green
Write-Host ""

# Menu de sélection
Write-Host "📦 QUE VOULEZ-VOUS GÉNÉRER?" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""
Write-Host "1. AAB (Android App Bundle) - Recommandé pour Play Store" -ForegroundColor White
Write-Host "2. APK signé - Pour distribution directe" -ForegroundColor White
Write-Host "3. Les deux (AAB + APK)" -ForegroundColor White
Write-Host "4. Annuler" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Votre choix (1-4)"

switch ($choice) {
    "1" {
        Write-Host ""
        Write-Host "🚀 Génération de l'AAB..." -ForegroundColor Cyan
        .\build-release.ps1 -AAB
    }
    "2" {
        Write-Host ""
        Write-Host "🚀 Génération de l'APK..." -ForegroundColor Cyan
        .\build-release.ps1 -APK
    }
    "3" {
        Write-Host ""
        Write-Host "🚀 Génération de l'AAB et de l'APK..." -ForegroundColor Cyan
        .\build-release.ps1 -Both
    }
    "4" {
        Write-Host "Opération annulée." -ForegroundColor Yellow
        exit 0
    }
    default {
        Write-Host "Choix invalide." -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "🎉 BUILD PRODUCTION TERMINÉ!" -ForegroundColor Green
Write-Host ""
