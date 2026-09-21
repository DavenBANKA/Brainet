-- Create system_announcements table for scheduled announcements
CREATE TABLE IF NOT EXISTS public.system_announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message TEXT NOT NULL,
    
    -- Scheduling
    start_time TIME, -- Heure de début (ex: 09:00:00)
    end_time TIME,   -- Heure de fin (ex: 17:00:00)
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0, -- Plus le nombre est élevé, plus la priorité est haute
    
    -- Metadata
    created_by UUID REFERENCES super_admins(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_announcements ENABLE ROW LEVEL SECURITY;

-- Allow read for everyone (public users can see active announcements)
CREATE POLICY "Public read active announcements" ON public.system_announcements
    FOR SELECT TO public
    USING (is_active = true);

-- Allow all operations for authenticated service role
CREATE POLICY "Admin full access to announcements" ON public.system_announcements
    FOR ALL TO public
    USING (true)
    WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_announcements_active ON public.system_announcements(is_active, priority DESC);
CREATE INDEX idx_announcements_time ON public.system_announcements(start_time, end_time);

-- Insert sample announcements
INSERT INTO public.system_announcements (message, start_time, end_time, priority, is_active)
VALUES 
    ('🎉 Bienvenue sur Brainet ! La plateforme d''apprentissage nouvelle génération.', '00:00:00', '23:59:59', 10, true),
    ('⚡ N''oubliez pas de suivre @daven pour des conseils exclusifs !', '09:00:00', '18:00:00', 5, true),
    ('🔥 Nouveau cours disponible : Maîtrisez l''IA en 30 jours !', '10:00:00', '20:00:00', 8, true);
