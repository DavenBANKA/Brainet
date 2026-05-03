# Script pour creer le keystore immediatement

Write-Host "Creation du keystore Brainet..." -ForegroundColor Cyan
Write-Host ""

# Trouver Java
$javaPath = (Get-Command java -ErrorAction SilentlyContinue).Source
if (-not $javaPath) {
    Write-Host "ERREUR: Java n'est pas installe!" -ForegroundColor Red
    exit 1
}

# Construire le chemin vers keytool
$javaHome = Split-Path (Split-Path $javaPath)
$keytoolPath = Join-Path $javaHome "bin\keytool.exe"

# Si keytool n'est pas trouve, essayer dans le meme dossier que java
if (-not (Test-Path $keytoolPath)) {
    $keytoolPath = Join-Path (Split-Path $javaPath) "keytool.exe"
}

# Derniere tentative: chercher dans Program Files
if (-not (Test-Path $keytoolPath)) {
    $possiblePaths = @(
        "C:\Program Files\Java\jdk-*\bin\keytool.exe",
        "C:\Program Files\Java\jre-*\bin\keytool.exe",
        "C:\Program Files (x86)\Java\jdk-*\bin\keytool.exe"
    )
    
    foreach ($pattern in $possiblePaths) {
        $found = Get-ChildItem $pattern -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($found) {
            $keytoolPath = $found.FullName
            break
        }
    }
}

if (-not (Test-Path $keytoolPath)) {
    Write-Host "ERREUR: keytool non trouve!" -ForegroundColor Red
    Write-Host "Java est installe mais keytool est introuvable." -ForegroundColor Yellow
    Write-Host "Reinstallez Java JDK depuis: https://www.oracle.com/java/technologies/downloads/" -ForegroundColor Yellow
    exit 1
}

Write-Host "Keytool trouve: $keytoolPath" -ForegroundColor Green
Write-Host ""

# Parametres
$keystorePath = "android/app/keystore/brainet-release-key.keystore"
$keystoreAlias = "brainet-key"
$password = "Brainet2026!"
$dname = "CN=Brainet Team, OU=Development, O=Brainet, L=Lome, ST=Maritime, C=TG"

# Creer le dossier si necessaire
$keystoreDir = Split-Path $keystorePath
if (-not (Test-Path $keystoreDir)) {
    New-Item -ItemType Directory -Path $keystoreDir -Force | Out-Null
}

# Verifier si le keystore existe deja
if (Test-Path $keystorePath) {
    Write-Host "Le keystore existe deja!" -ForegroundColor Yellow
    Write-Host "Emplacement: $keystorePath" -ForegroundColor White
    Write-Host ""
    exit 0
}

Write-Host "Generation du keystore..." -ForegroundColor Cyan
Write-Host "Mot de passe: $password" -ForegroundColor Yellow
Write-Host ""

# Generer le keystore
& $keytoolPath -genkey -v -keystore $keystorePath -alias $keystoreAlias -keyalg RSA -keysize 2048 -validity 9125 -storepass $password -keypass $password -dname $dname

if (Test-Path $keystorePath) {
    Write-Host ""
    Write-Host "Keystore cree avec succes!" -ForegroundColor Green
    Write-Host "Emplacement: $keystorePath" -ForegroundColor White
    Write-Host "Mot de passe: $password" -ForegroundColor Yellow
    Write-Host ""
    
    # Creer key.properties
    $keyPropertiesPath = "android/key.properties"
    $keyPropertiesContent = @"
storePassword=$password
keyPassword=$password
keyAlias=$keystoreAlias
storeFile=app/keystore/brainet-release-key.keystore
"@
    
    Set-Content -Path $keyPropertiesPath -Value $keyPropertiesContent -Encoding UTF8
    Write-Host "Fichier key.properties cree!" -ForegroundColor Green
    Write-Host ""
    
    Write-Host "IMPORTANT: Notez ce mot de passe: $password" -ForegroundColor Red
    Write-Host ""
    
} else {
    Write-Host "ERREUR: Le keystore n'a pas ete cree!" -ForegroundColor Red
    exit 1
}
