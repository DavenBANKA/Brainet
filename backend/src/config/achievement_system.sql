
-- Table des succès (Achievements/Badges)
CREATE TABLE IF NOT EXISTS student_achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    achievement_type TEXT NOT NULL, -- 'scholar', 'master', 'legend', 'boss'
    issued_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    UNIQUE(student_id, achievement_type)
);

-- Fonction pour vérifier et attribuer les badges de progression
CREATE OR REPLACE FUNCTION check_and_award_badges()
RETURNS TRIGGER AS $$
DECLARE
    cert_count INTEGER;
BEGIN
    -- 1. Compter les certificats avec une note >= 80% (Succès Académique)
    SELECT COUNT(*) INTO cert_count 
    FROM certificates 
    WHERE student_id = NEW.student_id AND grade >= 80;

    -- 2. Attribution du badge "Scholar" (1er certificat avec succès)
    IF cert_count >= 1 THEN
        INSERT INTO student_achievements (student_id, achievement_type)
        VALUES (NEW.student_id, 'scholar')
        ON CONFLICT DO NOTHING;
    END IF;

    -- 3. Attribution du badge "Master" (5 certificats)
    IF cert_count >= 5 THEN
        INSERT INTO student_achievements (student_id, achievement_type)
        VALUES (NEW.student_id, 'master')
        ON CONFLICT DO NOTHING;
    END IF;

    -- 4. Attribution du badge "Legend" (20 certificats)
    IF cert_count >= 20 THEN
        INSERT INTO student_achievements (student_id, achievement_type)
        VALUES (NEW.student_id, 'legend')
        ON CONFLICT DO NOTHING;
    END IF;

    -- 5. Attribution du badge "Boss Supreme" (> 20 certificats)
    -- On peut imaginer qu'il reste au niveau Legend ou on ajoute Boss
    IF cert_count > 20 THEN
        INSERT INTO student_achievements (student_id, achievement_type)
        VALUES (NEW.student_id, 'boss')
        ON CONFLICT DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger sur la création de certificats
DROP TRIGGER IF EXISTS trigger_award_badges ON certificates;
CREATE TRIGGER trigger_award_badges
AFTER INSERT OR UPDATE ON certificates
FOR EACH ROW
EXECUTE FUNCTION check_and_award_badges();
