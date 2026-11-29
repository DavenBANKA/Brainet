#!/bin/sh
# API Node : dépendances puis démarrage (secrets chargés par docker-entrypoint.sh).
set -e
cd /src/repo/backend
# Versions exactes du package-lock.json (installation reproductible) ; repli si absent.
if [ -f package-lock.json ]; then
  npm ci --omit=dev --no-fund --loglevel=error
else
  npm install --omit=dev --no-fund --loglevel=error
fi
exec sh docker-entrypoint.sh node src/server.js
