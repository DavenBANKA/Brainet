-- Table des likes de commentaires
CREATE TABLE IF NOT EXISTS social_comment_likes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    comment_id UUID NOT NULL REFERENCES social_comments(id) ON DELETE CASCADE,
    post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    user_type TEXT NOT NULL DEFAULT 'student',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(comment_id, user_id, user_type)
);

-- Ajouter colonne likes_count à social_comments si elle n'existe pas
ALTER TABLE social_comments ADD COLUMN IF NOT EXISTS likes_count INTEGER DEFAULT 0;

-- Fonction incrémenter likes commentaire
CREATE OR REPLACE FUNCTION increment_comment_likes(p_comment_id UUID)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    UPDATE social_comments SET likes_count = COALESCE(likes_count, 0) + 1 WHERE id = p_comment_id;
END;
$$;

-- Fonction décrémenter likes commentaire
CREATE OR REPLACE FUNCTION decrement_comment_likes(p_comment_id UUID)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    UPDATE social_comments SET likes_count = GREATEST(0, COALESCE(likes_count, 0) - 1) WHERE id = p_comment_id;
END;
$$;

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_social_comment_likes_comment_id ON social_comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_social_comment_likes_user ON social_comment_likes(user_id, user_type);
