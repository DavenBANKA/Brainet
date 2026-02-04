-- Mise à jour des fonctionnalités de gestion de communauté
DO $$
BEGIN
    -- 1. Ajout de la colonne pour restreindre l'écriture (all, admin_only)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization_groups' AND column_name = 'who_can_post') THEN
        ALTER TABLE organization_groups ADD COLUMN who_can_post VARCHAR(20) DEFAULT 'all';
    END IF;

    -- 2. S'assurer que la colonne creator_id existe pour identifier l'admin (si pas déjà présente)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization_groups' AND column_name = 'creator_id') THEN
        ALTER TABLE organization_groups ADD COLUMN creator_id UUID;
    END IF;
END $$;
