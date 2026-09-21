# Script de déploiement en production
# Ce script met à jour le backend et le frontend en production

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  DÉPLOIEMENT BRAINET EN PRODUCTION" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Pull les derniers changements
Write-Host "1. Récupération des derniers changements depuis GitHub..." -ForegroundColor Yellow
git pull origin main
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du pull Git" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Changements récupérés" -ForegroundColor Green
Write-Host ""

# 2. Backend - Installation des dépendances
Write-Host "2. Installation des dépendances backend..." -ForegroundColor Yellow
Set-Location backend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors de l'installation des dépendances backend" -ForegroundColor Red
    Set-Location ..
    exit 1
}
Write-Host "✓ Dépendances backend installées" -ForegroundColor Green
Write-Host ""

# 3. Redémarrage du backend avec PM2
Write-Host "3. Redémarrage du backend (PM2)..." -ForegroundColor Yellow
pm2 restart Brainet-api
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du redémarrage PM2" -ForegroundColor Red
    Set-Location ..
    exit 1
}
Write-Host "✓ Backend redémarré" -ForegroundColor Green
Write-Host ""

# 4. Retour au dossier racine
Set-Location ..

# 5. Frontend - Installation des dépendances
Write-Host "4. Installation des dépendances frontend..." -ForegroundColor Yellow
Set-Location frontend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors de l'installation des dépendances frontend" -ForegroundColor Red
    Set-Location ..
    exit 1
}
Write-Host "✓ Dépendances frontend installées" -ForegroundColor Green
Write-Host ""

# 6. Build du frontend
Write-Host "5. Build du frontend pour production..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du build frontend" -ForegroundColor Red
    Set-Location ..
    exit 1
}
Write-Host "✓ Frontend buildé" -ForegroundColor Green
Write-Host ""

# 7. Vérifier que SERVE_SPA est activé
Write-Host "6. Vérification de la configuration SERVE_SPA..." -ForegroundColor Yellow
Set-Location ..
$envContent = Get-Content backend/.env -Raw
if ($envContent -notmatch "SERVE_SPA=1") {
    Write-Host "⚠ SERVE_SPA n'est pas activé dans backend/.env" -ForegroundColor Yellow
    Write-Host "  Ajout de SERVE_SPA=1..." -ForegroundColor Yellow
    Add-Content -Path backend/.env -Value "`nSERVE_SPA=1`nFRONTEND_BUILD_PATH=../frontend/build"
    Write-Host "✓ SERVE_SPA activé" -ForegroundColor Green
} else {
    Write-Host "✓ SERVE_SPA déjà activé" -ForegroundColor Green
}
Write-Host ""

# 8. Redémarrage du backend avec PM2
Write-Host "7. Redémarrage du backend (PM2)..." -ForegroundColor Yellow
Set-Location backend
pm2 restart Brainet-api
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erreur lors du redémarrage PM2" -ForegroundColor Red
    Set-Location ..
    exit 1
}
Write-Host "✓ Backend redémarré" -ForegroundColor Green
Write-Host ""

# 9. Retour au dossier racine
Set-Location ..

# 8. Afficher le statut PM2
Write-Host "8. Statut des services..." -ForegroundColor Yellow
pm2 status
Write-Host ""

Write-Host "========================================" -ForegroundColor Green
Write-Host "  DÉPLOIEMENT TERMINÉ AVEC SUCCÈS !" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Commandes utiles:" -ForegroundColor Cyan
Write-Host "  pm2 logs Brainet-api    - Voir les logs du backend" -ForegroundColor White
Write-Host "  pm2 restart Brainet-api - Redémarrer le backend" -ForegroundColor White
Write-Host "  pm2 monit               - Monitorer les processus" -ForegroundColor White
Write-Host ""
