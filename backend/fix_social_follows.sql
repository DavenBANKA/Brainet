-- Fix social_follows table to use VARCHAR instead of UUID for Firebase IDs
-- This allows compatibility with Firebase authentication IDs

-- Drop existing table if it exists
DROP TABLE IF EXISTS social_follows CASCADE;

-- Recreate with VARCHAR for ID columns (Firebase compatible)
CREATE TABLE social_follows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    follower_id VARCHAR(255) NOT NULL,     -- Changed from UUID to VARCHAR
    follower_type VARCHAR(20) DEFAULT 'student',
    following_id VARCHAR(255) NOT NULL,    -- Changed from UUID to VARCHAR
    following_type VARCHAR(20) DEFAULT 'student',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(follower_id, following_id)
);

-- Create indexes for better performance
CREATE INDEX idx_social_follows_follower ON social_follows(follower_id);
CREATE INDEX idx_social_follows_following ON social_follows(following_id);

-- Enable RLS
ALTER TABLE social_follows ENABLE ROW LEVEL SECURITY;

-- Create simple policy for testing (allow all operations)
DROP POLICY IF EXISTS "Public social_follows access" ON social_follows;
CREATE POLICY "Public social_follows access" ON social_follows FOR ALL USING (true);

-- Display confirmation
SELECT 'social_follows table fixed successfully!' as status;
