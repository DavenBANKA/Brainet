
-- 1. Ensure engagement columns exist in social_posts
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'likes_count') THEN
        ALTER TABLE social_posts ADD COLUMN likes_count INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'comments_count') THEN
        ALTER TABLE social_posts ADD COLUMN comments_count INTEGER DEFAULT 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'views_count') THEN
        ALTER TABLE social_posts ADD COLUMN views_count INTEGER DEFAULT 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'reposts_count') THEN
        ALTER TABLE social_posts ADD COLUMN reposts_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- 2. Ensure indexes for performance
CREATE INDEX IF NOT EXISTS idx_social_posts_trending_filter ON social_posts(deleted_at, group_id) WHERE deleted_at IS NULL AND group_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_social_posts_created_at ON social_posts(created_at);

-- 3. Create RPC for combined trending Feed (Algorithm 1 PRO - Optimized with Jitter)
-- Professional Formula: 
-- Score = ( (EngagementScore + DiscoveryBonus) / Gravity ) * Jitter
-- Jitter: Adds ±10% random variation to make the feed feel "alive" on every refresh.
CREATE OR REPLACE FUNCTION get_trending_posts(limit_val INTEGER, offset_val INTEGER)
RETURNS SETOF social_posts AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM social_posts
  WHERE deleted_at IS NULL 
    AND group_id IS NULL -- Only public posts for global trending
  ORDER BY (
    (
      (
        (COALESCE(likes_count, 0) * 12) + 
        (COALESCE(comments_count, 0) * 25) + 
        (COALESCE(reposts_count, 0) * 40) +
        (LN(COALESCE(views_count, 0) + 1) * 10) +
        (CASE WHEN created_at > now() - interval '12 hours' THEN 60 ELSE 0 END) +
        (CASE WHEN COALESCE(views_count, 0) = 0 THEN 30 ELSE 0 END)
      ) / 
      POWER(EXTRACT(EPOCH FROM (now() - created_at))/3600 + 2, 1.5)
    ) * (0.9 + RANDOM() * 0.2) -- Jitter factor (0.9 to 1.1)
  ) DESC
  LIMIT limit_val
  OFFSET offset_val;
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
