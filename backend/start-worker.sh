#!/bin/bash

echo "========================================"
echo "DÉMARRAGE DU WORKER EN ARRIÈRE-PLAN"
echo "========================================"
echo ""

# Vérifier si PM2 est installé
if ! command -v pm2 &> /dev/null; then
    echo "PM2 n'est pas installé. Installation..."
    npm install -g pm2
fi

echo "Démarrage du worker avec PM2..."
pm2 start workers/backgroundWorker.js --name intelli-worker

echo ""
echo "========================================"
echo "WORKER DÉMARRÉ AVEC SUCCÈS"
echo "========================================"
echo ""
echo "Commandes utiles:"
echo "  pm2 status          - Voir le statut"
echo "  pm2 logs            - Voir les logs"
echo "  pm2 restart all     - Redémarrer"
echo "  pm2 stop all        - Arrêter"
echo "  pm2 monit           - Monitorer"
echo ""
