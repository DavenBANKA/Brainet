-- =========================================================================================================
-- MIGRATION: SOCIAL NETWORK & FOLLOW SYSTEM
-- =========================================================================================================

-- 1. SOCIAL NETWORK CORE (Posts, Likes, Comments)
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

CREATE INDEX IF NOT EXISTS idx_social_posts_created ON social_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_author ON social_posts(author_id);

CREATE TABLE IF NOT EXISTS social_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(post_id, user_id, user_type)
);

CREATE TABLE IF NOT EXISTS social_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE NOT NULL,
  author_id UUID NOT NULL,
  author_type TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_post ON social_comments(post_id);

-- 2. SOCIAL TRIGGERS (Counters)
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

CREATE OR REPLACE TRIGGER trigger_update_likes_count
AFTER INSERT OR DELETE ON social_likes
FOR EACH ROW EXECUTE FUNCTION update_likes_count();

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

CREATE OR REPLACE TRIGGER trigger_update_comments_count
AFTER INSERT OR DELETE ON social_comments
FOR EACH ROW EXECUTE FUNCTION update_comments_count();

CREATE OR REPLACE FUNCTION update_shares_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.original_post_id IS NOT NULL) THEN
    UPDATE social_posts SET shares_count = shares_count + 1 WHERE id = NEW.original_post_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trigger_update_shares_count
AFTER INSERT ON social_posts
FOR EACH ROW EXECUTE FUNCTION update_shares_count();

-- 3. FOLLOW SYSTEM (Relationships)
CREATE TABLE IF NOT EXISTS social_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL,
  follower_type TEXT NOT NULL,
  following_id UUID NOT NULL,
  following_type TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(follower_id, follower_type, following_id, following_type)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower ON social_follows(follower_id, follower_type);
CREATE INDEX IF NOT EXISTS idx_follows_following ON social_follows(following_id, following_type);

-- Add counters to user tables (if not exists)
ALTER TABLE students ADD COLUMN IF NOT EXISTS followers_count INTEGER DEFAULT 0;
ALTER TABLE students ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS followers_count INTEGER DEFAULT 0;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;

CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER AS $$
DECLARE
  delta INTEGER;
BEGIN
  IF (TG_OP = 'INSERT') THEN delta := 1; ELSE delta := -1; END IF;

  IF (TG_OP = 'INSERT' AND NEW.follower_type = 'student') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'student') THEN
    UPDATE students SET following_count = following_count + delta WHERE id = COALESCE(NEW.follower_id, OLD.follower_id);
  ELSIF (TG_OP = 'INSERT' AND NEW.follower_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'organization') THEN
    UPDATE organizations SET following_count = following_count + delta WHERE id = COALESCE(NEW.follower_id, OLD.follower_id);
  END IF;

  IF (TG_OP = 'INSERT' AND NEW.following_type = 'student') OR (TG_OP = 'DELETE' AND OLD.following_type = 'student') THEN
    UPDATE students SET followers_count = followers_count + delta WHERE id = COALESCE(NEW.following_id, OLD.following_id);
  ELSIF (TG_OP = 'INSERT' AND NEW.following_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.following_type = 'organization') THEN
    UPDATE organizations SET followers_count = followers_count + delta WHERE id = COALESCE(NEW.following_id, OLD.following_id);
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trigger_update_follow_counts
AFTER INSERT OR DELETE ON social_follows
FOR EACH ROW EXECUTE FUNCTION update_follow_counts();
