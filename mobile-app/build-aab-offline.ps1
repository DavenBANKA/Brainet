# Script PowerShell pour générer le AAB en mode offline
# Utilise les outils SDK déjà installés

Write-Host "🚀 Génération du fichier AAB (Mode Offline)" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host ""

# Configuration JAVA_HOME
$javaPaths = @(
    "C:\Program Files\Java\jdk-23",
    "C:\Program Files\Java\jdk-21",
    "C:\Program Files\Java\jdk-17"
)

$javaHome = $null
foreach ($path in $javaPaths) {
    if (Test-Path $path) {
        $javaHome = $path
        break
    }
}

if ($javaHome) {
    $env:JAVA_HOME = $javaHome
    Write-Host "✅ JAVA_HOME = $javaHome" -ForegroundColor Green
} else {
    Write-Host "❌ Java non trouvé!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📦 Génération du AAB..." -ForegroundColor Yellow
Write-Host ""

Set-Location android

# Utiliser --offline pour éviter les téléchargements
& .\gradlew bundleRelease --offline --no-daemon

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ AAB généré avec succès!" -ForegroundColor Green
    
    $aabPath = "app\build\outputs\bundle\release\app-release.aab"
    if (Test-Path $aabPath) {
        $destPath = "..\Brainet-release.aab"
        Copy-Item $aabPath $destPath -Force
        Write-Host "📦 Fichier: mobile-app\Brainet-release.aab" -ForegroundColor Cyan
    }
} else {
    Write-Host ""
    Write-Host "❌ Échec - Essayons sans --offline..." -ForegroundColor Yellow
    Write-Host ""
    
    & .\gradlew bundleRelease --no-daemon
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ AAB généré avec succès!" -ForegroundColor Green
        
        $aabPath = "app\build\outputs\bundle\release\app-release.aab"
        if (Test-Path $aabPath) {
            $destPath = "..\Brainet-release.aab"
            Copy-Item $aabPath $destPath -Force
            Write-Host "📦 Fichier: mobile-app\Brainet-release.aab" -ForegroundColor Cyan
        }
    }
}

Set-Location ..
