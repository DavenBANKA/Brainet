#!/bin/sh
# Après le clone : copie les scripts d'initialisation de la base dans le volume dbinit.
set -e
R=/src/repo
rm -f /dbinit/* /dbinit/.source
cp $R/infra/db/init/00_roles.sql /dbinit/00_roles.sql
cp $R/infra/db/init/01_authenticator.sh /dbinit/01_authenticator.sh
cp $R/infra/db/init/10_base.sql /dbinit/10_base.sql
cp $R/backend/src/config/referral_system.sql /dbinit/20_referral.sql
cp $R/backend/supabase_schema.sql /dbinit/30_admin.sql
cp $R/backend/migration_member_features.sql /dbinit/40_member.sql
cp $R/infra/db/init/50_ntn.sql /dbinit/50_ntn.sql
cp $R/infra/db/init/90_grants.sql /dbinit/90_grants.sql
chmod 755 /dbinit/01_authenticator.sh
date -u +%FT%TZ > /dbinit/.source
echo "SOURCE_OK $(date -u +%FT%TZ)"
