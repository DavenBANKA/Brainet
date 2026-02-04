-- Table pour stocker les rÉ©sultats des É©valuations et examens
CREATE TABLE IF NOT EXISTS evaluation_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  evaluation_type TEXT NOT NULL CHECK (evaluation_type IN ('weekly', 'final')),
  day_number INTEGER NOT NULL,
  questions JSONB NOT NULL,
  student_answers JSONB NOT NULL,
  correct_answers JSONB NOT NULL,
  score INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  passed BOOLEAN NOT NULL,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  viewed BOOLEAN DEFAULT FALSE
);

-- Index pour recherche rapide
CREATE INDEX idx_evaluation_results_enrollment ON evaluation_results(enrollment_id);
CREATE INDEX idx_evaluation_results_expires ON evaluation_results(expires_at);
CREATE INDEX idx_evaluation_results_viewed ON evaluation_results(viewed);

-- Commentaires
COMMENT ON TABLE evaluation_results IS 'Resultats des evaluations et examens avec correction detaillee';
COMMENT ON COLUMN evaluation_results.evaluation_type IS 'Type: weekly (evaluation hebdomadaire) ou final (examen final)';
COMMENT ON COLUMN evaluation_results.day_number IS 'Jour de l''evaluation (7, 14, 21, 30)';
COMMENT ON COLUMN evaluation_results.questions IS 'Questions de l''evaluation';
COMMENT ON COLUMN evaluation_results.student_answers IS 'Reponses de l''etudiant';
COMMENT ON COLUMN evaluation_results.correct_answers IS 'Bonnes reponses';
COMMENT ON COLUMN evaluation_results.score IS 'Nombre de bonnes reponses';
COMMENT ON COLUMN evaluation_results.percentage IS 'Pourcentage de reussite';
COMMENT ON COLUMN evaluation_results.passed IS 'Evaluation reussie (>= 70%)';
COMMENT ON COLUMN evaluation_results.expires_at IS 'Date d''expiration de la notification (24h apres soumission)';
COMMENT ON COLUMN evaluation_results.viewed IS 'L''etudiant a consulte la correction';
