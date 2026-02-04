-- Migration pour le systÉ¨me d'Abonnements (Followers/Following)

-- 1. Table des relations d'abonnement
CREATE TABLE IF NOT EXISTS social_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL, -- Celui qui s'abonne (É©tudiant ou org)
  follower_type TEXT NOT NULL, -- 'student' ou 'organization'
  following_id UUID NOT NULL, -- Celui qui est suivi (É©tudiant ou org)
  following_type TEXT NOT NULL, -- 'student' ou 'organization'
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(follower_id, follower_type, following_id, following_type) -- Pas de doublons
);

-- Index pour la recherche rapide des abonnements et abonnÉ©s
CREATE INDEX IF NOT EXISTS idx_follows_follower ON social_follows(follower_id, follower_type);
CREATE INDEX IF NOT EXISTS idx_follows_following ON social_follows(following_id, following_type);

-- 2. Mise É  jour des tables utilisateurs pour compter les abonnÉ©s (Optionnel mais performant)
-- On pourrait le faire dynamiquement avec COUNT(*), mais des colonnes cache sont mieux pour le scale.

-- Ajout colonnes pour STUDENTS
ALTER TABLE students ADD COLUMN IF NOT EXISTS followers_count INTEGER DEFAULT 0;
ALTER TABLE students ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;

-- Ajout colonnes pour ORGANIZATIONS
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS followers_count INTEGER DEFAULT 0;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;

-- 3. Triggers pour mettre É  jour les compteurs automatiquement

CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER AS $$
DECLARE
  delta INTEGER;
BEGIN
  IF (TG_OP = 'INSERT') THEN delta := 1; ELSE delta := -1; END IF;

  -- Update FOLLOWER (celui qui suit gagne +1 following)
  IF (TG_OP = 'INSERT' AND NEW.follower_type = 'student') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'student') THEN
    UPDATE students SET following_count = following_count + delta WHERE id = COALESCE(NEW.follower_id, OLD.follower_id);
  ELSIF (TG_OP = 'INSERT' AND NEW.follower_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'organization') THEN
    UPDATE organizations SET following_count = following_count + delta WHERE id = COALESCE(NEW.follower_id, OLD.follower_id);
  END IF;

  -- Update FOLLOWING (celui qui est suivi gagne +1 follower)
  IF (TG_OP = 'INSERT' AND NEW.following_type = 'student') OR (TG_OP = 'DELETE' AND OLD.following_type = 'student') THEN
    UPDATE students SET followers_count = followers_count + delta WHERE id = COALESCE(NEW.following_id, OLD.following_id);
  ELSIF (TG_OP = 'INSERT' AND NEW.following_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.following_type = 'organization') THEN
    UPDATE organizations SET followers_count = followers_count + delta WHERE id = COALESCE(NEW.following_id, OLD.following_id);
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_follow_counts
AFTER INSERT OR DELETE ON social_follows
FOR EACH ROW EXECUTE FUNCTION update_follow_counts();
