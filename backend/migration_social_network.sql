-- Migration pour le systÉ¨me RÉ©seau Social Global (Social Network)

-- 1. Table des publications (Posts Globaux)
CREATE TABLE IF NOT EXISTS social_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL, -- ID de l'É©tudiant ou de l'entreprise
  author_type TEXT NOT NULL, -- 'student' ou 'organization'
  content TEXT,
  media_type TEXT DEFAULT 'text', -- 'text', 'image', 'video', 'pdf'
  media_url TEXT, -- URL du fichier
  original_post_id UUID REFERENCES social_posts(id) ON DELETE SET NULL, -- Pour les reposts
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index pour le feed chrono
CREATE INDEX IF NOT EXISTS idx_social_posts_created ON social_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_author ON social_posts(author_id);

-- 2. Table des Likes
CREATE TABLE IF NOT EXISTS social_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL, -- 'student' ou 'organization'
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(post_id, user_id, user_type) -- Un seul like par utilisateur par post
);

-- 3. Table des Commentaires
CREATE TABLE IF NOT EXISTS social_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE NOT NULL,
  author_id UUID NOT NULL,
  author_type TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Index commentaire
CREATE INDEX IF NOT EXISTS idx_comments_post ON social_comments(post_id);

-- 4. Fonctions RPC pour incrÉ©menter/dÉ©crÉ©menter les compteurs (Optimisation)

-- Trigger pour Likes
CREATE OR REPLACE FUNCTION update_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE social_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE social_posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_likes_count
AFTER INSERT OR DELETE ON social_likes
FOR EACH ROW EXECUTE FUNCTION update_likes_count();

-- Trigger pour Commentaires
CREATE OR REPLACE FUNCTION update_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE social_posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE social_posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_comments_count
AFTER INSERT OR DELETE ON social_comments
FOR EACH ROW EXECUTE FUNCTION update_comments_count();

-- Trigger pour Repost (Shares) -> gÉ©rÉ© lors de l'insertion d'un post avec original_post_id
CREATE OR REPLACE FUNCTION update_shares_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.original_post_id IS NOT NULL) THEN
    UPDATE social_posts SET shares_count = shares_count + 1 WHERE id = NEW.original_post_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_shares_count
AFTER INSERT ON social_posts
FOR EACH ROW EXECUTE FUNCTION update_shares_count();
