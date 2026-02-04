-- Migration pour ajouter les champs manquants É  la table certificates

-- Ajouter les colonnes manquantes
ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS student_name TEXT,
ADD COLUMN IF NOT EXISTS course_name TEXT,
ADD COLUMN IF NOT EXISTS final_grade DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS exam_score DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS evaluations_average DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS certificate_number TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Mettre É  jour les colonnes existantes si nÉ©cessaire
-- La colonne s'appelle issued_at dans la table existante
ALTER TABLE certificates 
ALTER COLUMN issued_at SET DEFAULT NOW();

-- CrÉ©er un index sur certificate_number si pas dÉ©jÉ  existant
CREATE INDEX IF NOT EXISTS idx_certificates_number ON certificates(certificate_number);
CREATE INDEX IF NOT EXISTS idx_certificates_enrollment ON certificates(enrollment_id);

-- Commentaires
COMMENT ON COLUMN certificates.student_name IS 'Nom de l''etudiant';
COMMENT ON COLUMN certificates.course_name IS 'Nom du cours';
COMMENT ON COLUMN certificates.final_grade IS 'Note finale (60% examen + 40% evaluations)';
COMMENT ON COLUMN certificates.exam_score IS 'Note de l''examen final';
COMMENT ON COLUMN certificates.evaluations_average IS 'Moyenne des evaluations hebdomadaires';
COMMENT ON COLUMN certificates.certificate_number IS 'Numero unique du certificat (format: Brainet-YYYY-XXXXX)';

