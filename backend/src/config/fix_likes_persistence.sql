-- Fonction pour incrémenter les likes de manière atomique
CREATE OR REPLACE FUNCTION increment_likes_count(post_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE social_posts
    SET likes_count = COALESCE(likes_count, 0) + 1
    WHERE id = post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour décrémenter les likes de manière atomique
CREATE OR REPLACE FUNCTION decrement_likes_count(post_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE social_posts
    SET likes_count = GREATEST(0, COALESCE(likes_count, 0) - 1)
    WHERE id = post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- S'assurer que la colonne likes_count existe
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'likes_count') THEN
        ALTER TABLE social_posts ADD COLUMN likes_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- Synchronisation des likes existants (pour éviter que ça reste à 0 alors qu'il y a des lignes dans social_likes)
UPDATE social_posts
SET likes_count = (
    SELECT COUNT(*) 
    FROM social_likes 
    WHERE social_likes.post_id = social_posts.id
);
