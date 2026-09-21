-- Mise à jour du schéma pour supporter le profil LinkedIn
DO $$ 
BEGIN
    -- Table Students
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'bio') THEN
        ALTER TABLE students ADD COLUMN bio TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'headline') THEN
        ALTER TABLE students ADD COLUMN headline TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'location') THEN
        ALTER TABLE students ADD COLUMN location TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'avatar_url') THEN
        ALTER TABLE students ADD COLUMN avatar_url TEXT;
    END IF;

    -- Table Organizations
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'bio') THEN
        ALTER TABLE organizations ADD COLUMN bio TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'headline') THEN
        ALTER TABLE organizations ADD COLUMN headline TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'location') THEN
        ALTER TABLE organizations ADD COLUMN location TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organizations' AND column_name = 'avatar_url') THEN
        ALTER TABLE organizations ADD COLUMN avatar_url TEXT;
    END IF;
END $$;
