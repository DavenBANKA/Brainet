@echo off
echo Nettoyage du cache frontend...
cd frontend
rmdir /s /q node_modules\.cache
rmdir /s /q build
echo Cache nettoye! Redemarrez avec npm start
