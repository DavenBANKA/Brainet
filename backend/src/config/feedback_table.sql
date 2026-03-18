
-- Table pour stocker les feedbacks des utilisateurs
CREATE TABLE IF NOT EXISTS public.feedbacks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'read', 'replied')),
    response TEXT,
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index pour accélérer les recherches par utilisateur et par date
CREATE INDEX IF NOT EXISTS feedbacks_user_id_idx ON public.feedbacks(user_id);
CREATE INDEX IF NOT EXISTS feedbacks_created_at_idx ON public.feedbacks(created_at);

-- Activer Row Level Security (si utilisé avec l'authentification PostgreSQL)
-- ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

-- Note : Les politiques RLS dépendent de votre configuration d'authentification.
-- Si vous utilisez Students comme table personnalisée, adaptez les politiques.
