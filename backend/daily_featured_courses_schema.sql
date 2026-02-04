-- Table pour stocker les cours quotidiens mis en avant
CREATE TABLE IF NOT EXISTS daily_featured_courses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  featured_date DATE NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  level TEXT NOT NULL,
  category TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour recherche rapide par date
CREATE INDEX idx_daily_featured_date ON daily_featured_courses(featured_date);

-- Commentaires
COMMENT ON TABLE daily_featured_courses IS 'Cours quotidiens mis en avant sur la page Types de cours';
COMMENT ON COLUMN daily_featured_courses.featured_date IS 'Date É  laquelle le cours est mis en avant';
COMMENT ON COLUMN daily_featured_courses.title IS 'Titre du cours';
COMMENT ON COLUMN daily_featured_courses.description IS 'Description du cours';
COMMENT ON COLUMN daily_featured_courses.level IS 'Niveau du cours (DÉ©butant, IntermÉ©diaire, AvancÉ©)';
COMMENT ON COLUMN daily_featured_courses.category IS 'CatÉ©gorie du cours';
