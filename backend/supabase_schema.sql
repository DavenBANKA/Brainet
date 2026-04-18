-- Tables pour la plateforme de formation
-- IMPORTANT : ExÉ©cuter dans l'ordre pour respecter les dÉ©pendances

-- 1. Table des cours (doit Éªtre crÉ©É©e en premier)
CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  duration_days INTEGER DEFAULT 30,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Table des mÉ©tadonnÉ©es de cours
CREATE TABLE IF NOT EXISTS course_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  level TEXT DEFAULT 'dÉ©butant',
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(course_id)
);

-- 3. Table des É©tudiants (avec authentification)
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. Table des inscriptions
CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  current_day INTEGER DEFAULT 1,
  status TEXT DEFAULT 'active',
  final_grade DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(student_id, course_id)
);

-- 5. Table des modules quotidiens (leÉ§on + exercices + quiz)
CREATE TABLE IF NOT EXISTS daily_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  content JSONB NOT NULL,
  exercises JSONB NOT NULL,
  daily_quiz JSONB NOT NULL,
  estimated_duration INTEGER DEFAULT 120,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(course_id, day_number)
);

-- 6. Table des É©valuations hebdomadaires
CREATE TABLE IF NOT EXISTS evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  questions JSONB NOT NULL,
  correct_answers JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(course_id, day_number)
);

-- 7. Table des soumissions d'É©valuations
CREATE TABLE IF NOT EXISTS evaluation_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  evaluation_id UUID REFERENCES evaluations(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  grade DECIMAL(5,2),
  submitted_at TIMESTAMP DEFAULT NOW()
);

-- 8. Table de l'examen final
-- organization_id : optionnel en local ; en prod (multi-tenant) aligné sur les communautés (Brainet Academy).
CREATE TABLE IF NOT EXISTS final_exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  questions JSONB NOT NULL,
  correct_answers JSONB NOT NULL,
  organization_id UUID,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 9. Table des soumissions d'examen final
CREATE TABLE IF NOT EXISTS final_exam_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  final_exam_id UUID REFERENCES final_exams(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  grade DECIMAL(5,2),
  submitted_at TIMESTAMP DEFAULT NOW()
);

-- 10. Table des certificats
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  course_title TEXT NOT NULL,
  grade DECIMAL(5,2) NOT NULL,
  issued_at TIMESTAMP DEFAULT NOW()
);

-- 11. Table des soumissions de quiz quotidiens
CREATE TABLE IF NOT EXISTS daily_quiz_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  module_id UUID REFERENCES daily_modules(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  grade DECIMAL(5,2),
  submitted_at TIMESTAMP DEFAULT NOW()
);

-- Index pour amÉ©liorer les performances
CREATE INDEX IF NOT EXISTS idx_daily_modules_course ON daily_modules(course_id, day_number);
CREATE INDEX IF NOT EXISTS idx_evaluations_course ON evaluations(course_id, day_number);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_course_metadata_course ON course_metadata(course_id);
