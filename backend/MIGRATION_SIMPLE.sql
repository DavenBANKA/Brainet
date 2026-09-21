-- ============================================
-- MIGRATION SIMPLE: UUID → VARCHAR pour Firebase IDs
-- ============================================

BEGIN;

-- Étape 1: Identifier et supprimer manuellement les vues
-- (Vous devrez peut-être ajuster selon vos vues existantes)
DROP VIEW IF EXISTS organization_stats CASCADE;

-- Étape 2: Supprimer les contraintes FK (seulement pour les tables qui existent)
DO $$
BEGIN
    -- enrollments
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'enrollments') THEN
        ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS enrollments_student_id_fkey;
    END IF;
    
    -- student_notifications
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_notifications') THEN
        ALTER TABLE student_notifications DROP CONSTRAINT IF EXISTS student_notifications_student_id_fkey;
    END IF;
    
    -- student_progress
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_progress') THEN
        ALTER TABLE student_progress DROP CONSTRAINT IF EXISTS student_progress_student_id_fkey;
    END IF;
    
    -- student_groups
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_groups') THEN
        ALTER TABLE student_groups DROP CONSTRAINT IF EXISTS student_groups_student_id_fkey;
    END IF;
    
    -- favorites
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'favorites') THEN
        ALTER TABLE favorites DROP CONSTRAINT IF EXISTS favorites_student_id_fkey;
    END IF;
    
    -- certificates
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'certificates') THEN
        ALTER TABLE certificates DROP CONSTRAINT IF EXISTS certificates_student_id_fkey;
    END IF;
    
    -- exam_results
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'exam_results') THEN
        ALTER TABLE exam_results DROP CONSTRAINT IF EXISTS exam_results_student_id_fkey;
    END IF;
    
    -- evaluation_results
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evaluation_results') THEN
        ALTER TABLE evaluation_results DROP CONSTRAINT IF EXISTS evaluation_results_student_id_fkey;
    END IF;
    
    -- daily_quiz_submissions
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'daily_quiz_submissions') THEN
        ALTER TABLE daily_quiz_submissions DROP CONSTRAINT IF EXISTS daily_quiz_submissions_student_id_fkey;
    END IF;
    
    -- evaluation_submissions
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evaluation_submissions') THEN
        ALTER TABLE evaluation_submissions DROP CONSTRAINT IF EXISTS evaluation_submissions_student_id_fkey;
    END IF;
    
    -- final_exam_submissions
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'final_exam_submissions') THEN
        ALTER TABLE final_exam_submissions DROP CONSTRAINT IF EXISTS final_exam_submissions_student_id_fkey;
    END IF;
END $$;

-- Étape 3: Convertir students.id
ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);

-- Étape 4: Convertir toutes les colonnes student_id
ALTER TABLE enrollments ALTER COLUMN student_id TYPE VARCHAR(255);
ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);

-- Tables conditionnelles
DO $$
BEGIN
    -- student_progress
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_progress' AND column_name = 'student_id') THEN
        ALTER TABLE student_progress ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- student_groups
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_groups' AND column_name = 'student_id') THEN
        ALTER TABLE student_groups ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- favorites
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'favorites' AND column_name = 'student_id') THEN
        ALTER TABLE favorites ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- certificates
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'certificates' AND column_name = 'student_id') THEN
        ALTER TABLE certificates ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- exam_results
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'exam_results' AND column_name = 'student_id') THEN
        ALTER TABLE exam_results ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- evaluation_results
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'evaluation_results' AND column_name = 'student_id') THEN
        ALTER TABLE evaluation_results ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- daily_quiz_submissions
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'daily_quiz_submissions' AND column_name = 'student_id') THEN
        ALTER TABLE daily_quiz_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- evaluation_submissions
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'evaluation_submissions' AND column_name = 'student_id') THEN
        ALTER TABLE evaluation_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- final_exam_submissions
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'final_exam_submissions' AND column_name = 'student_id') THEN
        ALTER TABLE final_exam_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    -- messages
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'messages' AND column_name = 'sender_id') THEN
        ALTER TABLE messages ALTER COLUMN sender_id TYPE VARCHAR(255);
        ALTER TABLE messages ALTER COLUMN receiver_id TYPE VARCHAR(255);
    END IF;
    
    -- conversations
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'conversations' AND column_name = 'user1_id') THEN
        ALTER TABLE conversations ALTER COLUMN user1_id TYPE VARCHAR(255);
        ALTER TABLE conversations ALTER COLUMN user2_id TYPE VARCHAR(255);
    END IF;
    
    -- user_settings
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'user_settings' AND column_name = 'user_id') THEN
        ALTER TABLE user_settings ALTER COLUMN user_id TYPE VARCHAR(255);
    END IF;
END $$;

-- Étape 5: Recréer les contraintes FK
ALTER TABLE enrollments 
    ADD CONSTRAINT enrollments_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

ALTER TABLE student_notifications 
    ADD CONSTRAINT student_notifications_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_progress' AND column_name = 'student_id') THEN
        ALTER TABLE student_progress 
            ADD CONSTRAINT student_progress_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_groups' AND column_name = 'student_id') THEN
        ALTER TABLE student_groups 
            ADD CONSTRAINT student_groups_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'favorites' AND column_name = 'student_id') THEN
        ALTER TABLE favorites 
            ADD CONSTRAINT favorites_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'certificates' AND column_name = 'student_id') THEN
        ALTER TABLE certificates 
            ADD CONSTRAINT certificates_student_id_fkey 
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Étape 6: Recréer la vue organization_stats (si elle existait)
-- Vous devrez peut-être ajuster cette requête selon votre vue originale
CREATE OR REPLACE VIEW organization_stats AS
SELECT 
    o.id,
    o.name,
    COUNT(DISTINCT s.id) as student_count,
    COUNT(DISTINCT e.id) as enrollment_count,
    COUNT(DISTINCT og.id) as group_count
FROM organizations o
LEFT JOIN students s ON s.organization_id = o.id
LEFT JOIN enrollments e ON e.student_id = s.id
LEFT JOIN organization_groups og ON og.organization_id = o.id
GROUP BY o.id, o.name;

COMMIT;

-- Vérification
SELECT 
    table_name, 
    column_name, 
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE (column_name LIKE '%student_id%' OR (column_name = 'id' AND table_name = 'students'))
  AND table_schema = 'public'
ORDER BY table_name, column_name;

SELECT '✅ MIGRATION TERMINÉE !' as status;
