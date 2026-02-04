-- Add recurrence fields to system_announcements table
ALTER TABLE public.system_announcements 
ADD COLUMN IF NOT EXISTS recurrence_type VARCHAR(20) DEFAULT 'none',
ADD COLUMN IF NOT EXISTS recurrence_interval INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS recurrence_days INTEGER[] DEFAULT NULL,
ADD COLUMN IF NOT EXISTS last_shown_date DATE DEFAULT NULL;

-- Update existing announcements to have recurrence_type = 'daily' by default
UPDATE public.system_announcements 
SET recurrence_type = 'daily' 
WHERE recurrence_type IS NULL OR recurrence_type = 'none';

COMMENT ON COLUMN public.system_announcements.recurrence_type IS 'Types: none, daily, interval_days, weekly, monthly';
COMMENT ON COLUMN public.system_announcements.recurrence_interval IS 'Used with interval_days: show every X days';
COMMENT ON COLUMN public.system_announcements.recurrence_days IS 'Used with weekly: array of days (0=Sunday, 6=Saturday)';
COMMENT ON COLUMN public.system_announcements.last_shown_date IS 'Last date this announcement was shown';
