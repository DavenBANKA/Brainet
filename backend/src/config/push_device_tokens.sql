-- Tokens FCM / Web Push par utilisateur (Firebase UID étudiant)
-- À exécuter une fois sur la base Supabase / PostgreSQL liée.

CREATE TABLE IF NOT EXISTS push_device_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_uid TEXT NOT NULL,
  fcm_token TEXT NOT NULL UNIQUE,
  platform TEXT DEFAULT 'web',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_device_tokens_student_uid ON push_device_tokens(student_uid);

COMMENT ON TABLE push_device_tokens IS 'Jetons Firebase Cloud Messaging pour notifications push web & mobile';
