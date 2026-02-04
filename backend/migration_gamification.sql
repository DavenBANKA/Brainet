-- Migration pour le systÉ¨me de Gamification

-- 1. Table des niveaux et points (User Stats)
-- On pourrait l'ajouter É  'student_stats' mais une table dÉ©diÉ©e est plus propre pour l'extension
CREATE TABLE IF NOT EXISTS user_gamification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL, -- 'student' ou 'organization' (bien que souvent pour student)
  xp_points INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  current_streak INTEGER DEFAULT 0,
  last_activity_date DATE,
  UNIQUE(user_id, user_type)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_gamification_user ON user_gamification(user_id);
CREATE INDEX IF NOT EXISTS idx_gamification_points ON user_gamification(xp_points DESC); -- Leaderboard

-- 2. Table des Badges Obtenus
CREATE TABLE IF NOT EXISTS user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_type TEXT NOT NULL,
  badge_code TEXT NOT NULL, -- ex: 'first_post', 'course_complete', 'social_star'
  awarded_at TIMESTAMP DEFAULT NOW(),
  metadata JSONB
);

-- 3. Fonction Trigger pour Level Up auto
-- Formule simple: Level = sqrt(XP / 100) ou paliers fixes.
CREATE OR REPLACE FUNCTION check_level_up()
RETURNS TRIGGER AS $$
DECLARE
  new_level INTEGER;
BEGIN
  -- Palier simple : Tous les 1000 points = 1 niveau
  new_level := 1 + FLOOR(NEW.xp_points / 1000);
  
  IF (new_level > OLD.level) THEN
    NEW.level := new_level;
    -- Ici on pourrait insÉ©rer une notif "Level Up"
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_level_up
BEFORE UPDATE ON user_gamification
FOR EACH ROW EXECUTE FUNCTION check_level_up();

-- 4. Initialiser pour les É©tudiants existants ?
INSERT INTO user_gamification (user_id, user_type, xp_points)
SELECT id, 'student', 0 FROM students
ON CONFLICT DO NOTHING;
