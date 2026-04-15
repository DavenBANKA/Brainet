-- Migration pour ajouter le soft delete aux posts
-- À exécuter dans Supabase SQL Editor

-- Ajouter la colonne deleted_at
ALTER TABLE social_posts 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP DEFAULT NULL;

-- Ajouter un index pour les requêtes qui filtrent les posts non supprimés
CREATE INDEX IF NOT EXISTS idx_social_posts_deleted_at ON social_posts(deleted_at) WHERE deleted_at IS NULL;

-- Commentaire pour documentation
COMMENT ON COLUMN social_posts.deleted_at IS 'Timestamp de suppression douce. NULL = post actif, NOT NULL = post supprimé';

-- Vérifier que la colonne a été ajoutée
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'social_posts' AND column_name = 'deleted_at';

