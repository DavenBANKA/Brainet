
-- Drop conflicting functions to resolve PGRST203 error
DROP FUNCTION IF EXISTS increment_views(bigint);
DROP FUNCTION IF EXISTS increment_views(uuid);

-- Re-create the function using UUID which is the correct type for Brainet IDs
CREATE OR REPLACE FUNCTION increment_views(post_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE social_posts
  SET views_count = COALESCE(views_count, 0) + 1
  WHERE id = post_id;
END;
$$ LANGUAGE plpgsql;
