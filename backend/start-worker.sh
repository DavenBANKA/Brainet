#!/bin/bash

echo "========================================"
echo "DÉ‰MARRAGE DU WORKER EN ARRIÉˆRE-PLAN"
echo "========================================"
echo ""

# VÉ©rifier si PM2 est installÉ©
if ! command -v pm2 &> /dev/null; then
    echo "PM2 n'est pas installÉ©. Installation..."
    npm install -g pm2
fi

echo "DÉ©marrage du worker avec PM2..."
pm2 start workers/backgroundWorker.js --name Brainet-worker

echo ""
echo "========================================"
echo "WORKER DÉ‰MARRÉ‰ AVEC SUCCÉˆS"
echo "========================================"
echo ""
echo "Commandes utiles:"
echo "  pm2 status          - Voir le statut"
echo "  pm2 logs            - Voir les logs"
echo "  pm2 restart all     - RedÉ©marrer"
echo "  pm2 stop all        - ArrÉªter"
echo "  pm2 monit           - Monitorer"
echo ""

