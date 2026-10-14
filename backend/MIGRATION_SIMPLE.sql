-- Brainet : schéma et fonctions du réseau social.

BEGIN;

ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);

ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);

ALTER TABLE student_notifications
    ADD CONSTRAINT student_notifications_student_id_fkey
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

COMMIT;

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
