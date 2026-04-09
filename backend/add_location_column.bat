@echo off
chcp 65001 >nul
echo.
echo ========================================
echo   Migration: Ajout colonne location
echo ========================================
echo.
echo Exécution de la migration...
echo.

node run_add_location.js

echo.
echo Appuyez sur une touche pour fermer...
pause >nul
