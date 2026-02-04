-- Migration pour le système de bannissement
-- Ajout de la colonne status à la table students

ALTER TABLE students 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- Index pour le filtrage
CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);

COMMENT ON COLUMN students.status IS 'active: actif, banned: banni/suspendu';
