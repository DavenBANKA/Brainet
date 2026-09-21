-- ============================================================
-- FIX: Colonne member_count dans organization_groups
-- Maintenue automatiquement par triggers sur student_groups
-- À exécuter dans Supabase → SQL Editor
-- ============================================================

-- 1. Ajouter la colonne member_count si elle n'existe pas
ALTER TABLE organization_groups
  ADD COLUMN IF NOT EXISTS member_count INTEGER NOT NULL DEFAULT 0;

-- 2. Recalculer les counts actuels depuis student_groups
UPDATE organization_groups og
SET member_count = (
  SELECT COUNT(*)::int
  FROM student_groups sg
  WHERE sg.group_id = og.id
);

-- 3. Trigger : incrémenter à chaque nouveau membre
CREATE OR REPLACE FUNCTION increment_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE organization_groups
  SET member_count = member_count + 1
  WHERE id = NEW.group_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_increment_member_count ON student_groups;
CREATE TRIGGER trg_increment_member_count
AFTER INSERT ON student_groups
FOR EACH ROW
EXECUTE FUNCTION increment_group_member_count();

-- 4. Trigger : décrémenter à chaque départ
CREATE OR REPLACE FUNCTION decrement_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE organization_groups
  SET member_count = GREATEST(0, member_count - 1)
  WHERE id = OLD.group_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_decrement_member_count ON student_groups;
CREATE TRIGGER trg_decrement_member_count
AFTER DELETE ON student_groups
FOR EACH ROW
EXECUTE FUNCTION decrement_group_member_count();

-- 5. Vérification : afficher les 10 premiers groupes avec leur count
SELECT id, name, type, member_count
FROM organization_groups
ORDER BY member_count DESC
LIMIT 10;
