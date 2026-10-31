-- =====================================================================================
-- BRAINET PLATFORM — MASTER SCHEMA FOR NEON SERVERLESS POSTGRESQL
-- Generated for fast initial setup on Neon DB (Execute in SQL Editor)
-- =====================================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -------------------------------------------------------------------------------------
-- 1. USERS & IDENTITIES
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  headline TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  location TEXT DEFAULT '',
  website TEXT DEFAULT '',
  followers_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  posts_count INTEGER DEFAULT 0,
  email_verified BOOLEAN DEFAULT FALSE,
  is_verified BOOLEAN DEFAULT FALSE,
  has_badge BOOLEAN DEFAULT FALSE,
  settings JSONB DEFAULT '{"theme": "dark", "language": "fr", "notifications": true}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  headline TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  description TEXT DEFAULT '',
  followers_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS super_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'super_admin',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------------------------------------
-- 2. COMMUNITIES & GROUPS
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  description TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  creator_id UUID NOT NULL,
  creator_type TEXT NOT NULL DEFAULT 'student',
  member_count INTEGER DEFAULT 1,
  is_private BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL DEFAULT 'student',
  role TEXT NOT NULL DEFAULT 'member', -- 'creator', 'admin', 'member'
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(community_id, user_id, user_type)
);

-- -------------------------------------------------------------------------------------
-- 3. SOCIAL POSTS, CAROUSELS, REELS & STORIES
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS social_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL,
  author_type TEXT NOT NULL DEFAULT 'student', -- 'student' ou 'organization'
  content TEXT,
  media_type TEXT DEFAULT 'text', -- 'text', 'image', 'video', 'carousel', 'combined', 'moment'
  media_url TEXT,
  filename TEXT,
  location TEXT,
  group_id UUID REFERENCES communities(id) ON DELETE SET NULL,
  original_post_id UUID REFERENCES social_posts(id) ON DELETE SET NULL,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  extra JSONB DEFAULT '{}'::jsonb, -- parts for combined, aspect ratio, carousel slides
  deleted_at TIMESTAMPTZ DEFAULT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_social_posts_created ON social_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_author ON social_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_deleted ON social_posts(deleted_at);

-- LIKES
CREATE TABLE IF NOT EXISTS social_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id, user_type)
);

-- COMMENTS
CREATE TABLE IF NOT EXISTS social_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE NOT NULL,
  author_id UUID NOT NULL,
  author_type TEXT NOT NULL DEFAULT 'student',
  parent_id UUID REFERENCES social_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_post ON social_comments(post_id);

-- FOLLOWS
CREATE TABLE IF NOT EXISTS social_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL,
  follower_type TEXT NOT NULL DEFAULT 'student',
  following_id UUID NOT NULL,
  following_type TEXT NOT NULL DEFAULT 'student',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(follower_id, follower_type, following_id, following_type)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower ON social_follows(follower_id, follower_type);
CREATE INDEX IF NOT EXISTS idx_follows_following ON social_follows(following_id, following_type);

-- FAVORITES / BOOKMARKS
CREATE TABLE IF NOT EXISTS user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- -------------------------------------------------------------------------------------
-- 4. MESSAGING SYSTEM (Chat & Direct Conversations)
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL DEFAULT 'direct', -- 'direct', 'group'
  title TEXT,
  avatar_url TEXT,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL DEFAULT 'student',
  unread_count INTEGER DEFAULT 0,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(conversation_id, user_id, user_type)
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID NOT NULL,
  sender_type TEXT NOT NULL DEFAULT 'student',
  content TEXT,
  media_type TEXT DEFAULT 'text', -- 'text', 'image', 'video', 'audio', 'file'
  media_url TEXT,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at ASC);

-- -------------------------------------------------------------------------------------
-- 5. REFERRAL & BADGE REVENUE SYSTEM
-- -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS referral_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  total_qualified INTEGER DEFAULT 0,
  total_pending INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL,
  referred_id UUID NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'qualified'
  qualified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS referral_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  discount_percent INTEGER NOT NULL DEFAULT 10,
  state TEXT NOT NULL DEFAULT 'available', -- 'available', 'used', 'expired'
  expires_at TIMESTAMPTZ,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS badge_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  offer_code TEXT NOT NULL, -- 'monthly', 'quarterly', 'yearly'
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'FCFA',
  discount_percent INTEGER DEFAULT 0,
  payment_method TEXT DEFAULT 'wave', -- 'wave', 'orange_money', 'mtn_momo', 'card'
  status TEXT NOT NULL DEFAULT 'active', -- 'active', 'cancelled', 'expired'
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -------------------------------------------------------------------------------------
-- 6. AUTOMATIC COUNTERS TRIGGERS
-- -------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE social_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE social_posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_likes_count ON social_likes;
CREATE TRIGGER trigger_update_likes_count
AFTER INSERT OR DELETE ON social_likes
FOR EACH ROW EXECUTE FUNCTION update_likes_count();

CREATE OR REPLACE FUNCTION update_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE social_posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE social_posts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_comments_count ON social_comments;
CREATE TRIGGER trigger_update_comments_count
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

DROP TRIGGER IF EXISTS trigger_update_shares_count ON social_posts;
CREATE TRIGGER trigger_update_shares_count
AFTER INSERT ON social_posts
FOR EACH ROW EXECUTE FUNCTION update_shares_count();

CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER AS $$
DECLARE
  delta INTEGER;
BEGIN
  IF (TG_OP = 'INSERT') THEN delta := 1; ELSE delta := -1; END IF;

  IF (TG_OP = 'INSERT' AND NEW.follower_type = 'student') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'student') THEN
    UPDATE students SET following_count = GREATEST(0, following_count + delta) WHERE id = COALESCE(NEW.follower_id, OLD.follower_id);
  ELSIF (TG_OP = 'INSERT' AND NEW.follower_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'organization') THEN
    UPDATE organizations SET following_count = GREATEST(0, following_count + delta) WHERE id = COALESCE(NEW.follower_id, OLD.follower_id);
  END IF;

  IF (TG_OP = 'INSERT' AND NEW.following_type = 'student') OR (TG_OP = 'DELETE' AND OLD.following_type = 'student') THEN
    UPDATE students SET followers_count = GREATEST(0, followers_count + delta) WHERE id = COALESCE(NEW.following_id, OLD.following_id);
  ELSIF (TG_OP = 'INSERT' AND NEW.following_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.following_type = 'organization') THEN
    UPDATE organizations SET followers_count = GREATEST(0, followers_count + delta) WHERE id = COALESCE(NEW.following_id, OLD.following_id);
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_follow_counts ON social_follows;
CREATE TRIGGER trigger_update_follow_counts
AFTER INSERT OR DELETE ON social_follows
FOR EACH ROW EXECUTE FUNCTION update_follow_counts();
