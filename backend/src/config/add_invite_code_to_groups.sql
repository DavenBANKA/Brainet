-- Code d'invitation pour les groupes privés créés par des étudiants (sans entreprise)
ALTER TABLE organization_groups
ADD COLUMN IF NOT EXISTS invite_code VARCHAR(32);

CREATE UNIQUE INDEX IF NOT EXISTS idx_organization_groups_invite_code
ON organization_groups (invite_code)
WHERE invite_code IS NOT NULL;

COMMENT ON COLUMN organization_groups.invite_code IS 'Code unique pour rejoindre un groupe privé (hors intranet entreprise)';
