-- =============================================================================
-- Compteurs d'abonnés (followers_count / following_count) — pas de valeurs négatives
-- et mise à jour même si social_follows utilise le Firebase UID alors que students.id diffère.
-- Exécuter une fois dans Supabase → SQL Editor.
-- =============================================================================

-- (Optionnel) Supprimer les doublons avant d'ajouter un index unique :
-- DELETE FROM social_follows WHERE id IN (
--   SELECT id FROM (
--     SELECT id, ROW_NUMBER() OVER (
--       PARTITION BY follower_id, following_id ORDER BY created_at NULLS LAST, id
--     ) AS rn
--     FROM social_follows
--   ) x WHERE rn > 1
-- );

-- Index unique recommandé (échoue tant qu'il existe des doublons) :
-- CREATE UNIQUE INDEX IF NOT EXISTS uq_social_follows_pair
--   ON social_follows (follower_id, following_id);

CREATE OR REPLACE FUNCTION update_follow_counts()
RETURNS TRIGGER AS $$
DECLARE
  delta INTEGER;
  vf TEXT;
  vt TEXT;
BEGIN
  IF (TG_OP = 'INSERT') THEN
    delta := 1;
    vf := NEW.follower_id::text;
    vt := NEW.following_id::text;
  ELSE
    delta := -1;
    vf := OLD.follower_id::text;
    vt := OLD.following_id::text;
  END IF;

  IF (TG_OP = 'INSERT' AND NEW.follower_type = 'student') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'student') THEN
    UPDATE students
    SET following_count = GREATEST(0, COALESCE(following_count, 0) + delta)
    WHERE id::text = vf OR (uid IS NOT NULL AND uid::text = vf);
  ELSIF (TG_OP = 'INSERT' AND NEW.follower_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.follower_type = 'organization') THEN
    UPDATE organizations
    SET following_count = GREATEST(0, COALESCE(following_count, 0) + delta)
    WHERE id::text = vf;
  END IF;

  IF (TG_OP = 'INSERT' AND NEW.following_type = 'student') OR (TG_OP = 'DELETE' AND OLD.following_type = 'student') THEN
    UPDATE students
    SET followers_count = GREATEST(0, COALESCE(followers_count, 0) + delta)
    WHERE id::text = vt OR (uid IS NOT NULL AND uid::text = vt);
  ELSIF (TG_OP = 'INSERT' AND NEW.following_type = 'organization') OR (TG_OP = 'DELETE' AND OLD.following_type = 'organization') THEN
    UPDATE organizations
    SET followers_count = GREATEST(0, COALESCE(followers_count, 0) + delta)
    WHERE id::text = vt;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
