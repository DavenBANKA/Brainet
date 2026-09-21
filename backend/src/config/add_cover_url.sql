
-- Add cover_url column to students and organizations tables if it doesn't exist

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'cover_url') THEN
        ALTER TABLE students ADD COLUMN cover_url TEXT DEFAULT NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'cover_url') THEN
        ALTER TABLE organizations ADD COLUMN cover_url TEXT DEFAULT NULL;
    END IF;
END $$;
