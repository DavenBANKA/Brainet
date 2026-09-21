
-- Add settings column to students table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'settings') THEN
        ALTER TABLE students ADD COLUMN settings JSONB DEFAULT '{
            "notifications": {
                "emailNotifications": true,
                "courseReminders": true,
                "weeklyProgress": false,
                "newCourses": true
            },
            "theme": "light",
            "language": "fr"
        }'::jsonb;
    END IF;
END $$;
