-- ============================================
-- COMPLETION MIGRATION: UUID → VARCHAR for ALL Tables
-- ============================================
-- This script fixes the remaining tables that were missed in previous migrations
-- ============================================

BEGIN;

-- 1. organization_groups (MISSED in previous scripts)
ALTER TABLE organization_groups ALTER COLUMN created_by TYPE VARCHAR(255);
-- Some organization_ids might also need to be VARCHAR if they can be Firebase IDs
-- ALTER TABLE organization_groups ALTER COLUMN organization_id TYPE VARCHAR(255); 

-- 2. social_posts (author_id was still UUID)
ALTER TABLE social_posts ALTER COLUMN author_id TYPE VARCHAR(255);

-- 3. social_likes
ALTER TABLE social_likes ALTER COLUMN user_id TYPE VARCHAR(255);

-- 4. social_comments
ALTER TABLE social_comments ALTER COLUMN author_id TYPE VARCHAR(255);

-- 5. social_follows (follower_id and following_id)
ALTER TABLE social_follows ALTER COLUMN follower_id TYPE VARCHAR(255);
ALTER TABLE social_follows ALTER COLUMN following_id TYPE VARCHAR(255);

-- 6. Ensure student_notifications exists and uses VARCHAR
CREATE TABLE IF NOT EXISTS student_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(255) REFERENCES students(id) ON DELETE CASCADE,
    organization_id UUID,
    group_id UUID REFERENCES organization_groups(id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Add columns for social notifications if missing
ALTER TABLE student_notifications ADD COLUMN IF NOT EXISTS actor_id VARCHAR(255);
ALTER TABLE student_notifications ADD COLUMN IF NOT EXISTS resource_id UUID;
ALTER TABLE student_notifications ADD COLUMN IF NOT EXISTS resource_type TEXT;
ALTER TABLE student_notifications ADD COLUMN IF NOT EXISTS action_type TEXT;

COMMIT;
