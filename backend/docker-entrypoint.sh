#!/bin/sh
# Charge les secrets générés sur le serveur (volume /run/brainet), s'ils existent,
# puis lance la commande demandée. Hors Docker Hostinger : variables d'environnement classiques.
set -eu
S=/run/brainet
if [ -s "$S/service_role_key" ]; then
  export SUPABASE_KEY="$(cat $S/service_role_key)"
  export SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_KEY"
fi
if [ -s "$S/jwt_secret" ] && [ -z "${JWT_SECRET:-}" ]; then
  export JWT_SECRET="$(cat $S/jwt_secret)"
fi
if [ -s "$S/turn_secret" ] && [ -z "${TURN_SECRET:-}" ]; then
  export TURN_SECRET="$(cat $S/turn_secret)"
fi
# Compte de service Firebase déposé sur le serveur (trop long pour hPanel, limité à 256 caractères).
if [ -s "$S/firebase_service_account.json" ] && [ -z "${FIREBASE_SERVICE_ACCOUNT_JSON:-}" ]; then
  export FIREBASE_SERVICE_ACCOUNT_JSON="$(cat $S/firebase_service_account.json)"
fi
exec "$@"
