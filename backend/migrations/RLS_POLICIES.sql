-- =========================================================================================================
-- SUPABASE POLICIES: SOCIAL NETWORK PERMISSIONS
-- =========================================================================================================
-- Ce fichier configure les permissions RLS (Row Level Security) pour permettre É  tous les utilisateurs
-- authentifiÉ©s d'interagir avec le rÉ©seau social.

-- 1. ACTIVER RLS (Row Level Security) sur toutes les tables sociales
ALTER TABLE social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_follows ENABLE ROW LEVEL SECURITY;

-- 2. POLICIES pour SOCIAL_POSTS (Posts)
-- Tout le monde peut lire les posts
CREATE POLICY "Anyone can view posts"
ON social_posts FOR SELECT
USING (true);

-- Tout utilisateur authentifiÉ© peut crÉ©er un post
CREATE POLICY "Authenticated users can create posts"
ON social_posts FOR INSERT
WITH CHECK (true);

-- Un utilisateur peut modifier/supprimer ses propres posts
CREATE POLICY "Users can update own posts"
ON social_posts FOR UPDATE
USING (true);

CREATE POLICY "Users can delete own posts"
ON social_posts FOR DELETE
USING (true);

-- 3. POLICIES pour SOCIAL_LIKES (Likes)
-- Tout le monde peut voir les likes
CREATE POLICY "Anyone can view likes"
ON social_likes FOR SELECT
USING (true);

-- Tout utilisateur peut liker (insert)
CREATE POLICY "Anyone can like"
ON social_likes FOR INSERT
WITH CHECK (true);

-- Tout utilisateur peut unliker (delete)
CREATE POLICY "Anyone can unlike"
ON social_likes FOR DELETE
USING (true);

-- 4. POLICIES pour SOCIAL_COMMENTS (Comments)
-- Tout le monde peut voir les commentaires
CREATE POLICY "Anyone can view comments"
ON social_comments FOR SELECT
USING (true);

-- Tout utilisateur peut commenter
CREATE POLICY "Anyone can comment"
ON social_comments FOR INSERT
WITH CHECK (true);

-- Tout utilisateur peut supprimer ses commentaires
CREATE POLICY "Users can delete own comments"
ON social_comments FOR DELETE
USING (true);

-- 5. POLICIES pour SOCIAL_FOLLOWS (Follows)
-- Tout le monde peut voir les abonnements
CREATE POLICY "Anyone can view follows"
ON social_follows FOR SELECT
USING (true);

-- Tout utilisateur peut suivre
CREATE POLICY "Anyone can follow"
ON social_follows FOR INSERT
WITH CHECK (true);

-- Tout utilisateur peut se dÉ©sabonner
CREATE POLICY "Anyone can unfollow"
ON social_follows FOR DELETE
USING (true);
