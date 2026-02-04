-- Ajout de la colonne avatar_url à la table organization_groups
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization_groups' AND column_name = 'avatar_url') THEN
        ALTER TABLE organization_groups ADD COLUMN avatar_url VARCHAR(255);
    END IF;
END $$;
