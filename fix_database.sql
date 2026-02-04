-- =========================================================================================================
-- DATABASE FIX: COMMUNITIES & REWARDS SYSTEM
-- =========================================================================================================
-- INSTRUCTIONS: Copiez et collez ce script dans le "SQL Editor" de votre tableau de bord Supabase.
-- Ce script ajoute les colonnes manquantes pour les communautés et crée les tables de récompenses.

-- 1. Ajout du support des groupes dans les publications sociales
ALTER TABLE social_posts 
ADD COLUMN IF NOT EXISTS group_id UUID REFERENCES organization_groups(id) ON DELETE SET NULL;

-- 2. Création de la table des récompenses (Boutique Royale)
CREATE TABLE IF NOT EXISTS gamification_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  cost INTEGER NOT NULL, -- Coût en XP
  icon TEXT, -- Nom de l'icône Lucide (ex: 'Gem', 'Trophy')
  type TEXT DEFAULT 'badge', -- 'badge', 'frame', 'feature', 'access'
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Création de l'inventaire des utilisateurs
CREATE TABLE IF NOT EXISTS user_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL,
  reward_id UUID REFERENCES gamification_rewards(id) ON DELETE CASCADE,
  obtained_at TIMESTAMP DEFAULT NOW(),
  is_equipped BOOLEAN DEFAULT FALSE,
  UNIQUE(user_id, reward_id)
);

-- 4. Index pour optimiser les performances
CREATE INDEX IF NOT EXISTS idx_social_posts_group ON social_posts(group_id);
CREATE INDEX IF NOT EXISTS idx_inventory_user_id ON user_inventory(user_id);

-- 5. Insertion de récompenses par défaut pour initialiser la boutique
INSERT INTO gamification_rewards (name, description, cost, icon, type)
VALUES 
    ('Badge Apprenti Elite', 'Affiche un badge spécial sur votre profil.', 500, 'Award', 'badge'),
    ('Correction IA Prioritaire', 'Vos analyses IA sont traitées en priorité pendant 7 jours.', 1000, 'Zap', 'feature'),
    ('Accès Cercle VIP', 'Accès temporaire au cercle de recherche des experts.', 2500, 'Star', 'access'),
    ('Certificat d''Excellence IA', 'Un certificat de prestige pour couronner votre parcours.', 5000, 'FileText', 'badge')
ON CONFLICT (id) DO NOTHING;

-- 6. Mise à jour des permissions RLS
ALTER TABLE user_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE gamification_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view rewards" ON gamification_rewards FOR SELECT USING (true);
CREATE POLICY "Users can view own inventory" ON user_inventory FOR SELECT USING (true);
CREATE POLICY "Users can buy rewards" ON user_inventory FOR INSERT WITH CHECK (true);

-- Fin du script
