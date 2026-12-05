#!/bin/sh
# Réapplique les scripts idempotents sur une base existante (après une mise à jour du code).
# Usage : brainet-migrate (dans le conteneur db, ou service « migrate » avec PGHOST=db)
set -e
[ -z "${PGPASSWORD:-}" ] && [ -s /run/brainet/postgres_password ] && export PGPASSWORD="$(cat /run/brainet/postgres_password)"
# Un « restart » de Docker relance tous les services ensemble : on attend que le
# clone du code ait recopié des scripts récents (marque .source écrite par
# prepare.sh), au plus 2 minutes, pour ne pas appliquer l'ancienne version.
started=$(date +%s)
while [ $(( $(date +%s) - started )) -lt 120 ]; do
  m=$(stat -c %Y /docker-entrypoint-initdb.d/.source 2>/dev/null || echo 0)
  [ $(( started - m )) -lt 300 ] && break
  sleep 2
done
for f in /docker-entrypoint-initdb.d/10_base.sql /docker-entrypoint-initdb.d/20_referral.sql \
         /docker-entrypoint-initdb.d/30_admin.sql /docker-entrypoint-initdb.d/40_member.sql \
         /docker-entrypoint-initdb.d/50_ntn.sql \
         /docker-entrypoint-initdb.d/90_grants.sql; do
  echo "→ $f"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -q -f "$f"
done
echo "Migrations appliquées."
