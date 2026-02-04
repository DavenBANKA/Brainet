@echo off
echo ========================================
echo Correction du probleme d'affichage des images
echo ========================================
echo.

echo 1. Arret du serveur frontend...
taskkill /F /IM node.exe 2>nul
timeout /t 2 >nul

echo 2. Nettoyage du cache React...
cd frontend
if exist node_modules\.cache rmdir /s /q node_modules\.cache
if exist build rmdir /s /q build

echo 3. Nettoyage du cache npm...
npm cache clean --force

echo 4. Redemarrage du serveur...
echo.
echo Le serveur va demarrer. Ensuite:
echo - Ouvrez votre navigateur
echo - Appuyez sur Ctrl+Shift+R (ou Ctrl+F5) pour vider le cache
echo - Ou ouvrez les DevTools (F12) ^> Network ^> cochez "Disable cache"
echo.
start cmd /k "npm start"

echo.
echo ========================================
echo IMPORTANT: Videz le cache de votre navigateur!
echo - Chrome/Edge: Ctrl+Shift+R ou Ctrl+F5
echo - Firefox: Ctrl+Shift+R
echo ========================================
pause
