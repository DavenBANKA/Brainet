
-- 1. Ensure engagement columns exist in social_posts
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'likes_count') THEN
        ALTER TABLE social_posts ADD COLUMN likes_count INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'comments_count') THEN
        ALTER TABLE social_posts ADD COLUMN comments_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- 2. Create RPC for combined trending Feed
-- Formula: (Likes*5 + Comments*10 + Views) / (Hours+2)^1.8
CREATE OR REPLACE FUNCTION get_trending_posts(limit_val INTEGER, offset_val INTEGER)
RETURNS SETOF social_posts AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM social_posts
  WHERE group_id IS NULL -- Only public posts for global trending
  ORDER BY (
    (likes_count * 5 + comments_count * 10 + COALESCE(views_count, 0)) / 
    POWER(EXTRACT(EPOCH FROM (now() - created_at))/3600 + 2, 1.8)
  ) DESC
  LIMIT limit_val OFFSET offset_val;
END;
$$ LANGUAGE plpgsql;

-- 3. Create RPC for Trending Communities
-- Formula: (MembersCount*10 + ActivityCount*5) / (Hours+2)^1.5
CREATE OR REPLACE FUNCTION get_trending_groups(limit_val INTEGER)
RETURNS SETOF organization_groups AS $$
BEGIN
  RETURN QUERY
  SELECT og.*
  FROM organization_groups og
  LEFT JOIN (
    SELECT group_id, COUNT(*) as activity_count 
    FROM social_posts 
    WHERE created_at > now() - interval '7 days'
    GROUP BY group_id
  ) activity ON activity.group_id = og.id
  WHERE og.type = 'public'
  ORDER BY (
    (COALESCE(activity.activity_count, 0) * 10) / 
    POWER(EXTRACT(EPOCH FROM (now() - og.created_at))/3600 + 2, 1.2)
  ) DESC
  LIMIT limit_val;
END;
$$ LANGUAGE plpgsql;
