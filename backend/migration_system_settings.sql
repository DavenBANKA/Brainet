-- Create system_settings table
CREATE TABLE IF NOT EXISTS public.system_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    maintenance_mode BOOLEAN DEFAULT FALSE,
    commission_rate NUMERIC DEFAULT 15,
    ai_temperature NUMERIC DEFAULT 0.7,
    max_students_per_org INTEGER DEFAULT 500,
    announcement_message TEXT DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies (Assuming RLS is enabled on global level, but super admin bypasses it usually. If not, we set it.)
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Allow read for everyone (so frontend checks for maintenance/announcements)
CREATE POLICY "Public read for system settings" ON public.system_settings
    FOR SELECT TO public
    USING (true);

-- Allow update only for super admins (handled by service usually, but good practice)
-- Since we use service role in backend often, this is just for safety if client calls directly.
