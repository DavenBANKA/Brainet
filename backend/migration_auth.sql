-- Migration pour ajouter l'authentification
-- ExÉ©cutez ce script dans Supabase SQL Editor

-- 1. Supprimer l'ancienne table students et toutes ses dÉ©pendances
DROP TABLE IF EXISTS daily_quiz_submissions CASCADE;
DROP TABLE IF EXISTS certificates CASCADE;
DROP TABLE IF EXISTS final_exam_submissions CASCADE;
DROP TABLE IF EXISTS final_exams CASCADE;
DROP TABLE IF EXISTS evaluation_submissions CASCADE;
DROP TABLE IF EXISTS evaluations CASCADE;
DROP TABLE IF EXISTS daily_modules CASCADE;
DROP TABLE IF EXISTS enrollments CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS course_metadata CASCADE;
DROP TABLE IF EXISTS courses CASCADE;

-- 2. RecrÉ©er toutes les tables avec la nouvelle structure

-- Table des cours
CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  duration_days INTEGER DEFAULT 30,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table des mÉ©tadonnÉ©es de cours
CREATE TABLE course_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  level TEXT DEFAULT 'dÉ©butant',
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(course_id)
);

-- Table des É©tudiants (NOUVELLE STRUCTURE AVEC AUTHENTIFICATION)
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table des inscriptions
CREATE TABLE enrollments (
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

-- Table des modules quotidiens
CREATE TABLE daily_modules (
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

-- Table des É©valuations hebdomadaires
CREATE TABLE evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  questions JSONB NOT NULL,
  correct_answers JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(course_id, day_number)
);

-- Table des soumissions d'É©valuations
CREATE TABLE evaluation_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  evaluation_id UUID REFERENCES evaluations(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  grade DECIMAL(5,2),
  submitted_at TIMESTAMP DEFAULT NOW()
);

-- Table de l'examen final
CREATE TABLE final_exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  questions JSONB NOT NULL,
  correct_answers JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Table des soumissions d'examen final
CREATE TABLE final_exam_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  final_exam_id UUID REFERENCES final_exams(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  grade DECIMAL(5,2),
  submitted_at TIMESTAMP DEFAULT NOW()
);

-- Table des certificats
CREATE TABLE certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  course_title TEXT NOT NULL,
  grade DECIMAL(5,2) NOT NULL,
  issued_at TIMESTAMP DEFAULT NOW()
);

-- Table des soumissions de quiz quotidiens
CREATE TABLE daily_quiz_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  module_id UUID REFERENCES daily_modules(id) ON DELETE CASCADE,
  answers JSONB NOT NULL,
  grade DECIMAL(5,2),
  submitted_at TIMESTAMP DEFAULT NOW()
);

-- Index pour amÉ©liorer les performances
CREATE INDEX idx_daily_modules_course ON daily_modules(course_id, day_number);
CREATE INDEX idx_evaluations_course ON evaluations(course_id, day_number);
CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_course_metadata_course ON course_metadata(course_id);
CREATE INDEX idx_students_email ON students(email);
