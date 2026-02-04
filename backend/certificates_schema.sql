-- Table pour stocker les certificats gÉ©nÉ©rÉ©s
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  course_name TEXT NOT NULL,
  final_grade DECIMAL(5,2) NOT NULL,
  exam_score DECIMAL(5,2) NOT NULL,
  evaluations_average DECIMAL(5,2) NOT NULL,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  certificate_number TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour recherche rapide
CREATE INDEX idx_certificates_enrollment ON certificates(enrollment_id);
CREATE INDEX idx_certificates_number ON certificates(certificate_number);

-- Commentaires
COMMENT ON TABLE certificates IS 'Certificats delivres aux etudiants ayant reussi';
COMMENT ON COLUMN certificates.final_grade IS 'Note finale (60% examen + 40% evaluations)';
COMMENT ON COLUMN certificates.exam_score IS 'Note de l''examen final';
COMMENT ON COLUMN certificates.evaluations_average IS 'Moyenne des evaluations hebdomadaires';
COMMENT ON COLUMN certificates.certificate_number IS 'Numero unique du certificat (format: Brainet-YYYY-XXXXX)';

