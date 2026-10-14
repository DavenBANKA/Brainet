ALTER TABLE students ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{"notifications":{"likes":true,"comments":true,"messages":true,"follows":true},"theme":"light","language":"fr"}'::jsonb;
