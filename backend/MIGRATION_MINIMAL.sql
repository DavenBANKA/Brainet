-- Brainet : schéma et fonctions du réseau social.

BEGIN;

ALTER TABLE student_notifications DROP CONSTRAINT IF EXISTS student_notifications_student_id_fkey;

ALTER TABLE students ALTER COLUMN id TYPE VARCHAR(255);

ALTER TABLE student_notifications ALTER COLUMN student_id TYPE VARCHAR(255);

ALTER TABLE student_notifications
    ADD CONSTRAINT student_notifications_student_id_fkey
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE;

COMMIT;

SELECT '✅ MIGRATION MINIMALE TERMINÉE - Les tables principales sont converties !' as status;
