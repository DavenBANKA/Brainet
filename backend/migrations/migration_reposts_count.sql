-- Ajouter la colonne reposts_count à social_posts
ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS reposts_count INTEGER DEFAULT 0;

-- Mettre à jour les compteurs existants
UPDATE social_posts SET reposts_count = (
    SELECT COUNT(*) FROM social_posts sp2
    WHERE sp2.original_post_id = social_posts.id
    AND sp2.deleted_at IS NULL
) WHERE reposts_count = 0 OR reposts_count IS NULL;

-- Fonction pour incrémenter
CREATE OR REPLACE FUNCTION increment_reposts_count(p_post_id UUID)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    UPDATE social_posts SET reposts_count = COALESCE(reposts_count, 0) + 1 WHERE id = p_post_id;
END;
$$;
