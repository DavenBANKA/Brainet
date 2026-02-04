-- Ajout de la colonne pour les posts épinglés
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'is_pinned') THEN
        ALTER TABLE social_posts ADD COLUMN is_pinned BOOLEAN DEFAULT FALSE;
    END IF;
END $$;
