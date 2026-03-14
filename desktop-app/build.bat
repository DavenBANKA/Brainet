@echo off
echo 🚀 Build Brainet Desktop pour Windows...
echo.

REM Vérifier si Node.js est installé
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js n'est pas installé. Téléchargez-le depuis https://nodejs.org/
    pause
    exit /b 1
)

REM Installer les dépendances si nécessaire
if not exist "node_modules" (
    echo 📦 Installation des dépendances...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ Erreur lors de l'installation des dépendances
        pause
        exit /b 1
    )
)

REM Créer le dossier assets s'il n'existe pas
if not exist "assets" mkdir assets

REM Vérifier si l'icône existe
if not exist "assets\icon.ico" (
    echo ⚠️  ATTENTION: Icône manquante!
    echo    Placez votre logo Brainet dans assets\icon.ico
    echo    Vous pouvez convertir un PNG en ICO sur https://convertio.co/png-ico/
    echo.
    echo 🔄 Continuation du build avec icône par défaut...
)

REM Build de l'application
echo 🔨 Build de l'application...
npm run build-win
if %errorlevel% neq 0 (
    echo ❌ Erreur lors du build
    pause
    exit /b 1
)

echo.
echo ✅ Build terminé avec succès!
echo 📁 Fichiers générés dans le dossier 'dist\'
echo 💾 Installateur: dist\Brainet Setup 1.0.0.exe
echo.
echo 🎯 Vous pouvez maintenant:
echo    1. Distribuer l'installateur Brainet Setup 1.0.0.exe
echo    2. L'installer créera automatiquement un raccourci sur le bureau
echo    3. L'application apparaîtra dans le menu Démarrer
echo.
pause