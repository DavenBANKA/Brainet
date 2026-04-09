-- Migration: Ajouter la colonne location à la table social_posts
-- Date: 2024
-- Description: Permet de stocker les coordonnées GPS et l'adresse des posts

-- Vérifier si la colonne existe déjà
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'social_posts' 
        AND column_name = 'location'
    ) THEN
        -- Ajouter la colonne location de type JSONB
        ALTER TABLE social_posts 
        ADD COLUMN location JSONB DEFAULT NULL;
        
        RAISE NOTICE 'Colonne location ajoutée avec succès à social_posts';
    ELSE
        RAISE NOTICE 'La colonne location existe déjà dans social_posts';
    END IF;
END $$;

-- Créer un index pour améliorer les performances des requêtes sur location
CREATE INDEX IF NOT EXISTS idx_social_posts_location 
ON social_posts USING GIN (location);

-- Commentaire sur la colonne
COMMENT ON COLUMN social_posts.location IS 'Stocke les informations de localisation au format JSON: {latitude, longitude, address}';

-- Afficher un résumé
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'social_posts' 
AND column_name = 'location';
