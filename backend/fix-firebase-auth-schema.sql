-- Mise à jour du schéma pour supporter l'authentification Firebase

-- Ajouter la colonne uid si elle n'existe pas
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS uid VARCHAR(255) UNIQUE,
ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(50) DEFAULT 'email',
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Créer un index sur uid pour les performances
CREATE INDEX IF NOT EXISTS idx_students_uid ON students(uid);

-- Mettre à jour les étudiants existants pour avoir un uid basé sur leur id
UPDATE students 
SET uid = id::text 
WHERE uid IS NULL;

-- Ajouter une contrainte pour s'assurer que uid est toujours rempli
ALTER TABLE students 
ALTER COLUMN uid SET NOT NULL;

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger pour mettre à jour automatiquement updated_at
DROP TRIGGER IF EXISTS update_students_updated_at ON students;
CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Vérifier la structure finale
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'students' 
AND column_name IN ('uid', 'auth_provider', 'updated_at')
ORDER BY column_name;