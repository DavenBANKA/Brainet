@echo off
echo ========================================
echo DEMARRAGE DU WORKER EN ARRIERE-PLAN
echo ========================================
echo.

REM VÉ©rifier si PM2 est installÉ©
where pm2 >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo PM2 n'est pas installe. Installation...
    npm install -g pm2
)

echo Demarrage du worker avec PM2...
pm2 start workers/backgroundWorker.js --name Brainet-worker

echo.
echo ========================================
echo WORKER DEMARRE AVEC SUCCES
echo ========================================
echo.
echo Commandes utiles:
echo   pm2 status          - Voir le statut
echo   pm2 logs            - Voir les logs
echo   pm2 restart all     - Redemarrer
echo   pm2 stop all        - Arreter
echo   pm2 monit           - Monitorer
echo.

pause

