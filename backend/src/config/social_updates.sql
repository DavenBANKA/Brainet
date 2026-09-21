-- Ajout de la colonne views_count si elle n'existe pas
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'social_posts' AND column_name = 'views_count') THEN
        ALTER TABLE social_posts ADD COLUMN views_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- Création de la table social_follows pour gérer les abonnements
CREATE TABLE IF NOT EXISTS social_follows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    follower_id UUID NOT NULL, -- L'utilisateur qui s'abonne
    follower_type VARCHAR(20) DEFAULT 'student',
    following_id UUID NOT NULL, -- L'utilisateur suivi
    following_type VARCHAR(20) DEFAULT 'student',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(follower_id, following_id)
);

-- Activation de RLS pour social_follows
ALTER TABLE social_follows ENABLE ROW LEVEL SECURITY;

-- Politiques RLS simplifiées pour le test
DROP POLICY IF EXISTS "Public social_follows access" ON social_follows;
CREATE POLICY "Public social_follows access" ON social_follows FOR ALL USING (true);

-- Fonction pour incrémenter les vues de manière atomique
CREATE OR REPLACE FUNCTION increment_views(post_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE social_posts
    SET views_count = COALESCE(views_count, 0) + 1
    WHERE id = post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour incrémenter les commentaires (utilisée précédemment)
CREATE OR REPLACE FUNCTION increment_comments_count(post_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE social_posts
    SET comments_count = COALESCE(comments_count, 0) + 1
    WHERE id = post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
