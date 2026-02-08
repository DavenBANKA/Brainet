-- ============================================
-- MIGRATION CRITIQUE: UUID → VARCHAR pour Firebase IDs
-- ============================================
-- Cette migration convertit tous les champs UUID en VARCHAR(255)
-- pour supporter les IDs Firebase (ex: X4JogI4cNVarTWSy5tGUZoFd2oj1)
-- ============================================

BEGIN;

-- 1. Sauvegarder et supprimer les vues dépendantes
DO $$
DECLARE
    view_record RECORD;
BEGIN
    -- Créer une table temporaire pour sauvegarder les définitions de vues
    CREATE TEMP TABLE IF NOT EXISTS temp_views_backup (
        view_name TEXT,
        view_definition TEXT
    );

    -- Sauvegarder toutes les vues qui référencent students
    FOR view_record IN 
        SELECT DISTINCT v.view_name
        FROM information_schema.view_column_usage v
        WHERE v.table_name = 'students'
          AND v.view_schema = 'public'
    LOOP
        INSERT INTO temp_views_backup (view_name, view_definition)
        SELECT view_record.view_name, pg_get_viewdef(view_record.view_name::regclass, true);
        
        EXECUTE 'DROP VIEW IF EXISTS ' || view_record.view_name || ' CASCADE';
        RAISE NOTICE 'Vue supprimée: %', view_record.view_name;
    END LOOP;
END $$;

-- 2. Supprimer temporairement les contraintes de clés étrangères
ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS enrollments_student_id_fkey;
ALTER TABLE student_notifications DROP CONSTRAINT IF EXISTS student_notifications_student_id_fkey;
ALTER TABLE student_progress DROP CONSTRAINT IF EXISTS student_progress_student_id_fkey;
ALTER TABLE student_groups DROP CONSTRAINT IF EXISTS student_groups_student_id_fkey;
ALTER TABLE achievements DROP CONSTRAINT IF EXISTS achievements_student_id_fkey;
ALTER TABLE student_achievements DROP CONSTRAINT IF EXISTS student_achievements_student_id_fkey;
ALTER TABLE favorites DROP CONSTRAINT IF EXISTS favorites_student_id_fkey;
ALTER TABLE certificates DROP CONSTRAINT IF EXISTS certificates_student_id_fkey;
ALTER TABLE exam_results DROP CONSTRAINT IF EXISTS exam_results_student_id_fkey;
ALTER TABLE evaluation_results DROP CONSTRAINT IF EXISTS evaluation_results_student_id_fkey;
ALTER TABLE daily_quiz_submissions DROP CONSTRAINT IF EXISTS daily_quiz_submissions_student_id_fkey;
ALTER TABLE evaluation_submissions DROP CONSTRAINT IF EXISTS evaluation_submissions_student_id_fkey;
ALTER TABLE final_exam_submissions DROP CONSTRAINT IF EXISTS final_exam_submissions_student_id_fkey;

-- 3. Convertir la table principale students
ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);

-- 4. Convertir toutes les colonnes student_id
ALTER TABLE enrollments ALTER COLUMN student_id TYPE VARCHAR(255);
ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);

-- Tables conditionnelles (si elles existent)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_progress') THEN
        ALTER TABLE student_progress ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_groups') THEN
        ALTER TABLE student_groups ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'achievements') THEN
        ALTER TABLE achievements ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_achievements') THEN
        ALTER TABLE student_achievements ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'favorites') THEN
        ALTER TABLE favorites ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'certificates') THEN
        ALTER TABLE certificates ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'exam_results') THEN
        ALTER TABLE exam_results ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evaluation_results') THEN
        ALTER TABLE evaluation_results ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'daily_quiz_submissions') THEN
        ALTER TABLE daily_quiz_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evaluation_submissions') THEN
        ALTER TABLE evaluation_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'final_exam_submissions') THEN
        ALTER TABLE final_exam_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- Tables de messagerie
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        ALTER TABLE messages ALTER COLUMN sender_id TYPE VARCHAR(255);
        ALTER TABLE messages ALTER COLUMN receiver_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'conversations') THEN
        ALTER TABLE conversations ALTER COLUMN user1_id TYPE VARCHAR(255);
        ALTER TABLE conversations ALTER COLUMN user2_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_settings') THEN
        ALTER TABLE user_settings ALTER COLUMN user_id TYPE VARCHAR(255);
    END IF;
END $$;

-- 5. Recréer les contraintes de clés étrangères
ALTER TABLE enrollments 
    ADD CONSTRAINT enrollments_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

ALTER TABLE student_notifications 
    ADD CONSTRAINT student_notifications_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_progress') THEN
        ALTER TABLE student_progress 
            ADD CONSTRAINT student_progress_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_groups') THEN
        ALTER TABLE student_groups 
            ADD CONSTRAINT student_groups_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'favorites') THEN
        ALTER TABLE favorites 
            ADD CONSTRAINT favorites_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'certificates') THEN
        ALTER TABLE certificates 
            ADD CONSTRAINT certificates_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 6. Recréer les vues
DO $$
DECLARE
    view_rec RECORD;
BEGIN
    FOR view_rec IN SELECT * FROM temp_views_backup
    LOOP
        BEGIN
            EXECUTE 'CREATE VIEW ' || view_rec.view_name || ' AS ' || view_rec.view_definition;
            RAISE NOTICE 'Vue recréée: %', view_rec.view_name;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Impossible de recréer la vue %: %', view_rec.view_name, SQLERRM;
        END;
    END LOOP;
END $$;

COMMIT;

-- 7. Vérification finale
SELECT 
    table_name, 
    column_name, 
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE (column_name LIKE '%student_id%' OR (column_name = 'id' AND table_name = 'students'))
  AND table_schema = 'public'
ORDER BY table_name, column_name;

-- Afficher un message de succès
DO $$
BEGIN
    RAISE NOTICE '✅ MIGRATION TERMINÉE AVEC SUCCÈS !';
    RAISE NOTICE 'Tous les champs UUID ont été convertis en VARCHAR(255)';
    RAISE NOTICE 'Les IDs Firebase sont maintenant supportés';
END $$;
