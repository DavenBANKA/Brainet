
-- 1. Add views_count column to social_posts table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'views_count') THEN
        ALTER TABLE social_posts ADD COLUMN views_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- 2. Create the increment_views RPC function
CREATE OR REPLACE FUNCTION increment_views(post_id BIGINT)
RETURNS VOID AS $$
BEGIN
  UPDATE social_posts
  SET views_count = COALESCE(views_count, 0) + 1
  WHERE id = post_id;
END;
$$ LANGUAGE plpgsql;
