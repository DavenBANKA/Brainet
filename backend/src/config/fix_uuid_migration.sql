
-- FINAL ATTEMPT: UNIVERSAL UUID -> VARCHAR MIGRATION
-- This version drops EVERY possible FK targeting students/organizations by name and by reference.

BEGIN;

-- 1. SAVE & DROP VIEWS
CREATE TEMP TABLE temp_view_defs AS
SELECT 'organization_stats' as view_name, pg_get_viewdef('organization_stats'::regclass) as view_definition
WHERE EXISTS (SELECT 1 FROM pg_class WHERE relname = 'organization_stats');

DROP VIEW IF EXISTS organization_stats CASCADE;

-- 2. DYNAMICALLY DROP ALL FOREIGN KEYS THAT REFERENCE STUDENTS OR ORGANIZATIONS
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    -- We look for any FK where the referenced table is students or organizations
    FOR r IN (
        SELECT 
            pc.relname as table_name,
            pn.nspname as schema_name,
            pcon.conname as constraint_name
        FROM pg_constraint pcon
        JOIN pg_class pc ON pcon.conrelid = pc.oid
        JOIN pg_namespace pn ON pc.relnamespace = pn.oid
        WHERE pcon.contype = 'f'
        AND pcon.confrelid IN (
            SELECT oid FROM pg_class WHERE relname IN ('students', 'organizations')
        )
    ) LOOP
        EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT IF EXISTS %I CASCADE', r.schema_name, r.table_name, r.constraint_name);
    END LOOP;
END $$;

-- 3. SPECIFIC DROP FOR THE TROUBLESOME CONSTRAINT (Manual Backup)
ALTER TABLE IF EXISTS student_achievements DROP CONSTRAINT IF EXISTS student_achievements_student_id_fkey CASCADE;

-- 4. DROP PRIMARY KEYS & UNIQUE CONSTRAINTS
ALTER TABLE students DROP CONSTRAINT IF EXISTS students_pkey CASCADE;
ALTER TABLE organizations DROP CONSTRAINT IF EXISTS organizations_pkey CASCADE;

-- 5. CONVERT ALL COLUMNS (Parents and Children)
-- We do parents first
ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);
ALTER TABLE organizations ALTER COLUMN id TYPE VARCHAR(255);

-- We do children
DO $$ 
BEGIN 
    -- Notifications
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'student_notifications' AND column_name = 'student_id') THEN
        ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);
        ALTER TABLE student_notifications ALTER COLUMN actor_id TYPE VARCHAR(255);
    END IF;
    -- Enrollments
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'enrollments' AND column_name = 'student_id') THEN
        ALTER TABLE enrollments ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    -- Social
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'author_id') THEN
        ALTER TABLE social_posts ALTER COLUMN author_id TYPE VARCHAR(255);
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_likes' AND column_name = 'user_id') THEN
        ALTER TABLE social_likes ALTER COLUMN user_id TYPE VARCHAR(255);
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_comments' AND column_name = 'author_id') THEN
        ALTER TABLE social_comments ALTER COLUMN author_id TYPE VARCHAR(255);
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_follows' AND column_name = 'follower_id') THEN
        ALTER TABLE social_follows ALTER COLUMN follower_id TYPE VARCHAR(255);
        ALTER TABLE social_follows ALTER COLUMN following_id TYPE VARCHAR(255);
    END IF;
    -- Groups
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'student_groups' AND column_name = 'student_id') THEN
        ALTER TABLE student_groups ALTER COLUMN student_id TYPE VARCHAR(255);
        ALTER TABLE student_groups ALTER COLUMN organization_id TYPE VARCHAR(255);
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization_groups' AND column_name = 'organization_id') THEN
        ALTER TABLE organization_groups ALTER COLUMN organization_id TYPE VARCHAR(255);
        ALTER TABLE organization_groups ALTER COLUMN created_by TYPE VARCHAR(255);
    END IF;
    -- Gamification & Achievements
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_gamification' AND column_name = 'user_id') THEN
        ALTER TABLE user_gamification ALTER COLUMN user_id TYPE VARCHAR(255);
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'student_achievements' AND column_name = 'student_id') THEN
        ALTER TABLE student_achievements ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    -- Favorites
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_favorites' AND column_name = 'user_id') THEN
        ALTER TABLE user_favorites ALTER COLUMN user_id TYPE VARCHAR(255);
    END IF;
END $$;

-- 6. RESTORE PRIMARY KEYS
ALTER TABLE students ADD PRIMARY KEY (id);
ALTER TABLE organizations ADD PRIMARY KEY (id);

-- 7. RECREATE VIEWS
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT * FROM temp_view_defs LOOP
        IF r.view_definition IS NOT NULL THEN
            EXECUTE 'CREATE VIEW ' || r.view_name || ' AS ' || r.view_definition;
        END IF;
    END LOOP;
END $$;

COMMIT;






