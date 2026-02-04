-- Migration pour la Boutique de RÉ©compenses (Rewards Shop)

-- 1. Table des RÉ©compenses Disponibles
CREATE TABLE IF NOT EXISTS gamification_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  cost INTEGER NOT NULL, -- CoÉ»t en XP
  icon TEXT, -- Identification visuelle ou URL
  type TEXT DEFAULT 'badge', -- 'badge', 'frame', 'feature', 'access'
  is_active BOOLEAN DEFAULT TRUE
);

-- InsÉ©rer quelques rÉ©compenses par dÉ©faut
INSERT INTO gamification_rewards (name, description, cost, icon, type) VALUES
('Badge Pionnier', 'Montrez que vous É©tiez lÉ  au dÉ©but.', 500, 'Trophy', 'badge'),
('Cadre DorÉ©', 'Un cadre brillant pour votre avatar.', 1000, 'Circle', 'frame'),
('Expert IA', 'Badge de spÉ©cialisation en Brainetgence Artificielle.', 2500, 'Brain', 'badge'),
('Consultation 15min', 'AccÉ¨s prioritaire É  un mentor pour 15 minutes.', 5000, 'Clock', 'access');

-- 2. Table de l'Inventaire Utilisateur
CREATE TABLE IF NOT EXISTS user_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL,
  reward_id UUID REFERENCES gamification_rewards(id),
  obtained_at TIMESTAMP DEFAULT NOW(),
  is_equipped BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_inventory_user ON user_inventory(user_id);

