-- Ajout de la colonne cover_url à la table organization_groups
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization_groups' AND column_name = 'cover_url') THEN
        ALTER TABLE organization_groups ADD COLUMN cover_url VARCHAR(255);
    END IF;
END $$;
