# PostgreSQL Brainet : le schéma complet est appliqué au premier démarrage
# (volume de données vide). Contexte de construction : racine du dépôt.
FROM postgres:16-alpine
COPY infra/db/init/00_roles.sql             /docker-entrypoint-initdb.d/00_roles.sql
COPY infra/db/init/01_authenticator.sh      /docker-entrypoint-initdb.d/01_authenticator.sh
COPY infra/db/init/10_base.sql              /docker-entrypoint-initdb.d/10_base.sql
COPY backend/src/config/referral_system.sql /docker-entrypoint-initdb.d/20_referral.sql
COPY backend/supabase_schema.sql            /docker-entrypoint-initdb.d/30_admin.sql
COPY backend/migration_member_features.sql  /docker-entrypoint-initdb.d/40_member.sql
COPY infra/db/init/50_ntn.sql                /docker-entrypoint-initdb.d/50_ntn.sql
COPY infra/db/init/90_grants.sql            /docker-entrypoint-initdb.d/90_grants.sql
COPY infra/db/migrate.sh                    /usr/local/bin/brainet-migrate
RUN chmod +x /docker-entrypoint-initdb.d/01_authenticator.sh /usr/local/bin/brainet-migrate
