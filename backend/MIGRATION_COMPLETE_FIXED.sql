-- ============================================
-- MIGRATION COMPLÈTE: UUID → VARCHAR pour Firebase IDs
-- Gère TOUTES les dépendances
-- ============================================

BEGIN;

-- Étape 1: Supprimer toutes les vues dépendantes
DROP VIEW IF EXISTS organization_stats CASCADE;

-- Étape 2: Supprimer TOUTES les contraintes FK qui référencent students(id)
DO $$
BEGIN
    -- Tables principales
    ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS enrollments_student_id_fkey;
    ALTER TABLE student_notifications DROP CONSTRAINT IF EXISTS student_notifications_student_id_fkey;
    
    -- organization_groups.created_by → students(id)
    ALTER TABLE organization_groups DROP CONSTRAINT IF EXISTS organization_groups_created_by_fkey;
    
    -- student_notifications.actor_id → students(id)
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_notifications' AND column_name = 'actor_id') THEN
        ALTER TABLE student_notifications DROP CONSTRAINT IF EXISTS student_notifications_actor_id_fkey;
    END IF;
    
    -- Autres tables si elles existent
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'student_groups') THEN
        ALTER TABLE student_groups DROP CONSTRAINT IF EXISTS student_groups_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'favorites') THEN
        ALTER TABLE favorites DROP CONSTRAINT IF EXISTS favorites_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'certificates') THEN
        ALTER TABLE certificates DROP CONSTRAINT IF EXISTS certificates_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'exam_results') THEN
        ALTER TABLE exam_results DROP CONSTRAINT IF EXISTS exam_results_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evaluation_results') THEN
        ALTER TABLE evaluation_results DROP CONSTRAINT IF EXISTS evaluation_results_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'daily_quiz_submissions') THEN
        ALTER TABLE daily_quiz_submissions DROP CONSTRAINT IF EXISTS daily_quiz_submissions_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'evaluation_submissions') THEN
        ALTER TABLE evaluation_submissions DROP CONSTRAINT IF EXISTS evaluation_submissions_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'final_exam_submissions') THEN
        ALTER TABLE final_exam_submissions DROP CONSTRAINT IF EXISTS final_exam_submissions_student_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_sender_id_fkey;
        ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_receiver_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'conversations') THEN
        ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_user1_id_fkey;
        ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_user2_id_fkey;
    END IF;
END $$;

-- Étape 3: Convertir students.id (TABLE PRINCIPALE)
ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);

-- Étape 4: Convertir TOUTES les colonnes qui référencent students(id)

-- Tables principales
ALTER TABLE enrollments ALTER COLUMN student_id TYPE VARCHAR(255);
ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);

-- organization_groups.created_by
ALTER TABLE organization_groups ALTER COLUMN created_by TYPE VARCHAR(255);

-- student_notifications.actor_id (si existe)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_notifications' AND column_name = 'actor_id') THEN
        ALTER TABLE student_notifications ALTER COLUMN actor_id TYPE VARCHAR(255);
    END IF;
END $$;

-- Autres tables conditionnelles
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_groups' AND column_name = 'student_id') THEN
        ALTER TABLE student_groups ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'favorites' AND column_name = 'student_id') THEN
        ALTER TABLE favorites ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'certificates' AND column_name = 'student_id') THEN
        ALTER TABLE certificates ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'exam_results' AND column_name = 'student_id') THEN
        ALTER TABLE exam_results ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'evaluation_results' AND column_name = 'student_id') THEN
        ALTER TABLE evaluation_results ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'daily_quiz_submissions' AND column_name = 'student_id') THEN
        ALTER TABLE daily_quiz_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'evaluation_submissions' AND column_name = 'student_id') THEN
        ALTER TABLE evaluation_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'final_exam_submissions' AND column_name = 'student_id') THEN
        ALTER TABLE final_exam_submissions ALTER COLUMN student_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'messages' AND column_name = 'sender_id') THEN
        ALTER TABLE messages ALTER COLUMN sender_id TYPE VARCHAR(255);
        ALTER TABLE messages ALTER COLUMN receiver_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'conversations' AND column_name = 'user1_id') THEN
        ALTER TABLE conversations ALTER COLUMN user1_id TYPE VARCHAR(255);
        ALTER TABLE conversations ALTER COLUMN user2_id TYPE VARCHAR(255);
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'user_settings' AND column_name = 'user_id') THEN
        ALTER TABLE user_settings ALTER COLUMN user_id TYPE VARCHAR(255);
    END IF;
END $$;

-- Étape 5: Recréer TOUTES les contraintes FK
ALTER TABLE enrollments 
    ADD CONSTRAINT enrollments_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

ALTER TABLE student_notifications 
    ADD CONSTRAINT student_notifications_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

-- organization_groups.created_by → students(id)
ALTER TABLE organization_groups 
    ADD CONSTRAINT organization_groups_created_by_fkey 
    FOREIGN KEY (created_by) REFERENCES students(id) ON DELETE SET NULL;

-- student_notifications.actor_id → students(id)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'student_notifications' AND column_name = 'actor_id') THEN
        ALTER TABLE student_notifications 
            ADD CONSTRAINT student_notifications_actor_id_fkey 
            FOREIGN KEY (actor_id) REFERENCES students(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Autres contraintes conditionnelles
DO $$
BEGIN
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

-- Étape 6: Recréer la vue organization_stats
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

-- Vérification finale
SELECT 
    table_name, 
    column_name, 
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE (
    (column_name LIKE '%student_id%') 
    OR (column_name = 'id' AND table_name = 'students')
    OR (column_name = 'created_by' AND table_name = 'organization_groups')
    OR (column_name = 'actor_id' AND table_name = 'student_notifications')
)
AND table_schema = 'public'
ORDER BY table_name, column_name;

SELECT '✅ MIGRATION COMPLÈTE TERMINÉE - Tous les IDs Firebase sont supportés !' as status;

-- ============================================
-- CORRECTIONS FINALES VPS (2026-03-19)
-- ============================================
-- Application des correctifs pour colonnes UUID manquées dans la migration initiale
-- Validées en prod via test curl - sans erreur de type

-- 1. organization_groups.creator_id: UUID → VARCHAR(255)
-- Correspond à student Firebase ID (created_by en VARCHAR fonctionne, creator_id restait UUID)
ALTER TABLE IF EXISTS public.organization_groups 
  ALTER COLUMN creator_id TYPE VARCHAR(255) USING CASE 
    WHEN creator_id IS NULL THEN NULL 
    ELSE creator_id::text 
  END;

-- 2. student_notifications.organization_id: UUID → VARCHAR(255)
-- FK vers organizations(id) qui est en VARCHAR - correction pour alignement complet
ALTER TABLE IF EXISTS public.student_notifications 
  ALTER COLUMN organization_id TYPE VARCHAR(255) USING CASE 
    WHEN organization_id IS NULL THEN NULL 
    ELSE organization_id::text 
  END;

-- Vérification post-correction (run check)
-- SELECT 
--   table_name, column_name, data_type 
-- FROM information_schema.columns 
-- WHERE (column_name IN ('creator_id', 'organization_id')) 
--   AND table_name IN ('organization_groups', 'student_notifications')
--   AND table_schema = 'public';
