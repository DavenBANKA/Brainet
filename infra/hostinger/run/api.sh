#!/bin/sh
# API Node : dépendances puis démarrage (secrets chargés par docker-entrypoint.sh).
set -e
cd /src/repo/backend
npm install --omit=dev --no-audit --no-fund --loglevel=error
exec sh docker-entrypoint.sh node src/server.js
