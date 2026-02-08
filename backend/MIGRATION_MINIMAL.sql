-- ============================================
-- MIGRATION MINIMALE: UUID → VARCHAR pour Firebase IDs
-- Seulement les tables essentielles
-- ============================================

BEGIN;

-- Étape 1: Supprimer la vue organization_stats
DROP VIEW IF EXISTS organization_stats CASCADE;

-- Étape 2: Supprimer les contraintes FK des tables principales
ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS enrollments_student_id_fkey;
ALTER TABLE student_notifications DROP CONSTRAINT IF EXISTS student_notifications_student_id_fkey;

-- Étape 3: Convertir students.id (TABLE PRINCIPALE)
ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);

-- Étape 4: Convertir les colonnes student_id des tables principales
ALTER TABLE enrollments ALTER COLUMN student_id TYPE VARCHAR(255);
ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);

-- Étape 5: Recréer les contraintes FK
ALTER TABLE enrollments 
    ADD CONSTRAINT enrollments_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

ALTER TABLE student_notifications 
    ADD CONSTRAINT student_notifications_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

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

-- Vérification
SELECT 
    table_name, 
    column_name, 
    data_type,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name IN ('students', 'enrollments', 'student_notifications')
  AND column_name IN ('id', 'student_id')
  AND table_schema = 'public'
ORDER BY table_name, column_name;

SELECT '✅ MIGRATION MINIMALE TERMINÉE - Les tables principales sont converties !' as status;
