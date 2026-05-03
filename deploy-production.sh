#!/bin/bash
# Script de déploiement en production
# Ce script met à jour le backend et le frontend en production

echo "========================================"
echo "  DÉPLOIEMENT BRAINET EN PRODUCTION"
echo "========================================"
echo ""

# 1. Pull les derniers changements
echo "1. Récupération des derniers changements depuis GitHub..."
git pull origin main
if [ $? -ne 0 ]; then
    echo "❌ Erreur lors du pull Git"
    exit 1
fi
echo "✓ Changements récupérés"
echo ""

# 2. Backend - Installation des dépendances
echo "2. Installation des dépendances backend..."
cd backend
npm install
if [ $? -ne 0 ]; then
    echo "❌ Erreur lors de l'installation des dépendances backend"
    cd ..
    exit 1
fi
echo "✓ Dépendances backend installées"
echo ""

# 3. Redémarrage du backend avec PM2
echo "3. Redémarrage du backend (PM2)..."
pm2 restart Brainet-api
if [ $? -ne 0 ]; then
    echo "❌ Erreur lors du redémarrage PM2"
    cd ..
    exit 1
fi
echo "✓ Backend redémarré"
echo ""

# 4. Retour au dossier racine
cd ..

# 5. Frontend - Installation des dépendances
echo "4. Installation des dépendances frontend..."
cd frontend
npm install
if [ $? -ne 0 ]; then
    echo "❌ Erreur lors de l'installation des dépendances frontend"
    cd ..
    exit 1
fi
echo "✓ Dépendances frontend installées"
echo ""

# 6. Build du frontend
echo "5. Build du frontend pour production..."
npm run build
if [ $? -ne 0 ]; then
    echo "❌ Erreur lors du build frontend"
    cd ..
    exit 1
fi
echo "✓ Frontend buildé"
echo ""

# 7. Vérifier que SERVE_SPA est activé
echo "6. Vérification de la configuration SERVE_SPA..."
cd ..
if ! grep -q "SERVE_SPA=1" backend/.env; then
    echo "⚠ SERVE_SPA n'est pas activé dans backend/.env"
    echo "  Ajout de SERVE_SPA=1..."
    echo "" >> backend/.env
    echo "SERVE_SPA=1" >> backend/.env
    echo "FRONTEND_BUILD_PATH=../frontend/build" >> backend/.env
    echo "✓ SERVE_SPA activé"
else
    echo "✓ SERVE_SPA déjà activé"
fi
echo ""

# 8. Redémarrage du backend avec PM2
echo "7. Redémarrage du backend (PM2)..."
cd backend
pm2 restart Brainet-api
if [ $? -ne 0 ]; then
    echo "❌ Erreur lors du redémarrage PM2"
    cd ..
    exit 1
fi
echo "✓ Backend redémarré"
echo ""

# 9. Retour au dossier racine
cd ..

# 8. Afficher le statut PM2
echo "8. Statut des services..."
pm2 status
echo ""

echo "========================================"
echo "  DÉPLOIEMENT TERMINÉ AVEC SUCCÈS !"
echo "========================================"
echo ""
echo "Commandes utiles:"
echo "  pm2 logs Brainet-api    - Voir les logs du backend"
echo "  pm2 restart Brainet-api - Redémarrer le backend"
echo "  pm2 monit               - Monitorer les processus"
echo ""
