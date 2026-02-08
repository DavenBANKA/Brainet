-- Migration pour convertir tous les UUID en VARCHAR pour supporter les IDs Firebase
-- Les IDs Firebase sont des chaînes comme "X4JogI4cNVarTWSy5tGUZoFd2oj1"

BEGIN;

-- Sauvegarder la définition de la vue organization_stats
CREATE TEMP TABLE temp_view_def AS
SELECT pg_get_viewdef('organization_stats'::regclass) as view_definition;

-- Supprimer la vue temporairement
DROP VIEW IF EXISTS organization_stats CASCADE;

-- 1. Table students
ALTER TABLE students 
  ALTER COLUMN id TYPE VARCHAR(255);

-- 2. Table enrollments
ALTER TABLE enrollments 
  ALTER COLUMN student_id TYPE VARCHAR(255);

-- 3. Table student_notifications
ALTER TABLE student_notifications 
  ALTER COLUMN student_id TYPE VARCHAR(255);

-- 4. Table student_progress
ALTER TABLE student_progress 
  ALTER COLUMN student_id TYPE VARCHAR(255);

-- 5. Table student_groups (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_groups') THEN
    ALTER TABLE student_groups 
      ALTER COLUMN student_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 6. Table achievements (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'achievements') THEN
    ALTER TABLE achievements 
      ALTER COLUMN student_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 7. Table student_achievements (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_achievements') THEN
    ALTER TABLE student_achievements 
      ALTER COLUMN student_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 8. Table favorites (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'favorites') THEN
    ALTER TABLE favorites 
      ALTER COLUMN student_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 9. Table certificates (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'certificates') THEN
    ALTER TABLE certificates 
      ALTER COLUMN student_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 10. Table exam_results (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'exam_results') THEN
    ALTER TABLE exam_results 
      ALTER COLUMN student_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 11. Table evaluation_results (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evaluation_results') THEN
    ALTER TABLE evaluation_results 
      ALTER COLUMN student_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 12. Table messages (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
    ALTER TABLE messages 
      ALTER COLUMN sender_id TYPE VARCHAR(255),
      ALTER COLUMN receiver_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 13. Table conversations (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'conversations') THEN
    ALTER TABLE conversations 
      ALTER COLUMN user1_id TYPE VARCHAR(255),
      ALTER COLUMN user2_id TYPE VARCHAR(255);
  END IF;
END $$;

-- 14. Table user_settings (si elle existe)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_settings') THEN
    ALTER TABLE user_settings 
      ALTER COLUMN user_id TYPE VARCHAR(255);
  END IF;
END $$;

COMMIT;

-- Recréer la vue organization_stats
DO $$
DECLARE
  view_def TEXT;
BEGIN
  SELECT view_definition INTO view_def FROM temp_view_def;
  IF view_def IS NOT NULL THEN
    EXECUTE 'CREATE VIEW organization_stats AS ' || view_def;
  END IF;
END $$;

-- Vérification
SELECT 
  table_name, 
  column_name, 
  data_type 
FROM information_schema.columns 
WHERE column_name LIKE '%student_id%' 
   OR column_name = 'id' AND table_name IN ('students')
   OR column_name LIKE '%user%id%'
ORDER BY table_name, column_name;
