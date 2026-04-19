-- Obsolète : colonne retirée via backend/src/config/drop_private_groups_feature.sql
-- Code d'invitation (ancienne fonctionnalité groupes privés à code)
ALTER TABLE organization_groups
ADD COLUMN IF NOT EXISTS invite_code VARCHAR(32);

CREATE UNIQUE INDEX IF NOT EXISTS idx_organization_groups_invite_code
ON organization_groups (invite_code)
WHERE invite_code IS NOT NULL;

COMMENT ON COLUMN organization_groups.invite_code IS 'Code unique pour rejoindre un groupe privé (hors intranet entreprise)';
