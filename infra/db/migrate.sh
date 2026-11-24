#!/bin/sh
# Réapplique les scripts idempotents sur une base existante (après une mise à jour du code).
# Usage : brainet-migrate (dans le conteneur db, ou service « migrate » avec PGHOST=db)
set -e
[ -z "${PGPASSWORD:-}" ] && [ -s /run/brainet/postgres_password ] && export PGPASSWORD="$(cat /run/brainet/postgres_password)"
for f in /docker-entrypoint-initdb.d/10_base.sql /docker-entrypoint-initdb.d/20_referral.sql \
         /docker-entrypoint-initdb.d/30_admin.sql /docker-entrypoint-initdb.d/40_member.sql \
         /docker-entrypoint-initdb.d/90_grants.sql; do
  echo "→ $f"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -q -f "$f"
done
echo "Migrations appliquées."
