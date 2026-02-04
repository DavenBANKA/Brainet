DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'avatar_url') THEN
        ALTER TABLE students ADD COLUMN avatar_url TEXT;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'avatar_url') THEN
        ALTER TABLE organizations ADD COLUMN avatar_url TEXT;
    END IF;
END $$;
