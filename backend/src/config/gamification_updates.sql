
-- 1. Add streak and activity_history columns to user_gamification if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_gamification' AND column_name = 'streak') THEN
        ALTER TABLE user_gamification ADD COLUMN streak INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_gamification' AND column_name = 'activity_history') THEN
        ALTER TABLE user_gamification ADD COLUMN activity_history JSONB DEFAULT '[]'::jsonb;
    END IF;
END $$;
