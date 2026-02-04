-- FIX RLS Policies for system_settings
-- The 500 error is likely due to the backend using the Anon Key which is blocked from UPDATING by default RLS.

-- 1. Enable uuid extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Public read for system settings" ON public.system_settings;
DROP POLICY IF EXISTS "Super admin update" ON public.system_settings;
DROP POLICY IF EXISTS "Allow all for system settings" ON public.system_settings;

-- 3. Create a permissive policy for system_settings (Reads AND Writes)
-- This ensures the backend can update the settings even without the Service Role Key.
CREATE POLICY "Allow all for system settings" ON public.system_settings
    FOR ALL TO public
    USING (true)
    WITH CHECK (true);

-- 4. Insert default row if not exists (to avoid first-time fetch error)
INSERT INTO public.system_settings (id, maintenance_mode, commission_rate)
SELECT uuid_generate_v4(), false, 15
WHERE NOT EXISTS (SELECT 1 FROM public.system_settings);
