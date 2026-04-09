-- Migration pour supporter l'authentification Firebase Google
-- À exécuter dans Supabase SQL Editor

-- 1. Ajouter les colonnes manquantes
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS uid VARCHAR(255),
ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(50) DEFAULT 'email',
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- 2. Remplir les UID manquants avec l'ID existant
UPDATE students 
SET uid = id::text 
WHERE uid IS NULL OR uid = '';

-- 3. Créer un index unique sur uid
CREATE UNIQUE INDEX IF NOT EXISTS idx_students_uid ON students(uid);

-- 4. Rendre uid obligatoire
ALTER TABLE students 
ALTER COLUMN uid SET NOT NULL;

-- 5. Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 6. Trigger pour updated_at
DROP TRIGGER IF EXISTS update_students_updated_at ON students;
CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 7. Vérification finale
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'students' 
AND column_name IN ('uid', 'auth_provider', 'updated_at', 'first_name', 'last_name', 'email')
ORDER BY column_name;