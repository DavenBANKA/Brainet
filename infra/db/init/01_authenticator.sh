#!/bin/sh
# Pose le mot de passe du rôle `authenticator` (utilisé par PostgREST).
set -e
if [ -z "${AUTHENTICATOR_PASSWORD:-}" ] && [ -n "${AUTHENTICATOR_PASSWORD_FILE:-}" ]; then
  AUTHENTICATOR_PASSWORD="$(cat "$AUTHENTICATOR_PASSWORD_FILE")"
fi
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -c "ALTER ROLE authenticator WITH LOGIN PASSWORD '${AUTHENTICATOR_PASSWORD}';"
