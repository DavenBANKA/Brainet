-- Migration: Add settings column to students table
-- Description: Stores user preferences, username, and onboarding status.

ALTER TABLE public.students 
ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;
