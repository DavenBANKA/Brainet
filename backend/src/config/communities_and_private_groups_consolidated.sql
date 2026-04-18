-- =============================================================================
-- Brainet — Communautés ouvertes + groupes privés (consolidé)
-- =============================================================================
-- À exécuter dans Supabase → SQL Editor (une fois par environnement), après le
-- schéma de base (organization_groups, student_groups, students, organizations,
-- student_notifications, final_exams, etc.).
--
-- Contenu fusionné à partir de :
--   private_closed_groups.sql
--   ensure_organization_groups_nullable.sql (redondant avec partie 1 ci-dessous)
--   create_organization_group_student_fn.sql
--   seed_brainet_organization.sql
--   final_exams_organization_id.sql
--
-- Non inclus (fonctionnalité retirée côté app) : invite_code, group_invite_links
-- → voir drop_private_groups_feature.sql si vous devez nettoyer une ancienne base.
--
-- Après exécution : Settings → API → « Reload schema » si la RPC n’apparaît pas.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- A) Sémantique du type de groupe (public / private entreprise / closed = privé social)
-- -----------------------------------------------------------------------------
COMMENT ON COLUMN organization_groups.type IS
  'public: communauté ouverte ; private: cercle intra-organisation ; closed: groupe privé, membres invités par le créateur uniquement';

CREATE INDEX IF NOT EXISTS idx_groups_type ON organization_groups (type);

-- -----------------------------------------------------------------------------
-- B) organization_id nullable (groupes sans entreprise) + trigger notifications org.
-- -----------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.create_organization_group_student(text, text, text, uuid);

ALTER TABLE public.organization_groups
  ALTER COLUMN organization_id DROP NOT NULL;

ALTER TABLE public.organization_groups
  ALTER COLUMN organization_id DROP DEFAULT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'student_groups' AND column_name = 'organization_id'
  ) THEN
    ALTER TABLE public.student_groups ALTER COLUMN organization_id DROP NOT NULL;
    ALTER TABLE public.student_groups ALTER COLUMN organization_id DROP DEFAULT;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.notify_students_new_group()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.organization_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.student_notifications (student_id, organization_id, group_id, type, title, message)
  SELECT
    s.id,
    NEW.organization_id,
    NEW.id,
    'group_invitation',
    'Nouveau groupe disponible : ' || NEW.name,
    'L''entreprise a créé un nouveau groupe. Souhaitez-vous le rejoindre ?'
  FROM public.students s
  WHERE s.organization_id IS NOT DISTINCT FROM NEW.organization_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_notify_students_new_group ON public.organization_groups;
CREATE TRIGGER trigger_notify_students_new_group
  AFTER INSERT ON public.organization_groups
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_students_new_group();

-- -----------------------------------------------------------------------------
-- C) RPC : création de groupe (communauté ou groupe privé) — évite l’erreur 42804
--     sur organization_id (cast uuid / default toxique).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_organization_group_student(
  p_name text,
  p_description text,
  p_type text,
  p_created_by text DEFAULT NULL
)
RETURNS public.organization_groups
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_creator uuid;
  r public.organization_groups%ROWTYPE;
BEGIN
  IF p_created_by IS NOT NULL AND btrim(p_created_by) <> '' THEN
    BEGIN
      v_creator := p_created_by::uuid;
    EXCEPTION
      WHEN invalid_text_representation THEN
        v_creator := NULL;
    END;
  ELSE
    v_creator := NULL;
  END IF;

  INSERT INTO public.organization_groups (name, description, type, created_by)
  VALUES (p_name, p_description, p_type, v_creator)
  RETURNING * INTO r;

  RETURN r;
END;
$$;

REVOKE ALL ON FUNCTION public.create_organization_group_student(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_organization_group_student(text, text, text, text) TO postgres;
GRANT EXECUTE ON FUNCTION public.create_organization_group_student(text, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_organization_group_student(text, text, text, text) TO authenticated;

COMMENT ON FUNCTION public.create_organization_group_student(text, text, text, text) IS
  'Création groupe (communauté / groupe privé) — évite 42804 sur organization_id.';

-- -----------------------------------------------------------------------------
-- D) Organisation système « Brainet Academy » (FK / alignement backend brainetOrg.js)
-- -----------------------------------------------------------------------------
INSERT INTO organizations (
  id,
  name,
  email,
  password_hash,
  access_code,
  status,
  subscription_status
)
VALUES (
  'a86c13d9-2afd-4eb4-a8de-df7642878234',
  'Brainet Academy',
  'brainet.academy.system@noreply.brainet',
  '$2b$10$LzRu6eJlk6h1.vtyASBx7uqtDppAhUmVgR7t46t66/WatO1lpbFM2',
  'BRN-ACAD-SYS',
  'active',
  'unpaid'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = COALESCE(NULLIF(TRIM(organizations.email), ''), EXCLUDED.email),
  password_hash = COALESCE(organizations.password_hash, EXCLUDED.password_hash),
  access_code = COALESCE(organizations.access_code, EXCLUDED.access_code),
  status = CASE
    WHEN organizations.status IN ('rejected', 'suspended') THEN organizations.status
    ELSE COALESCE(organizations.status, EXCLUDED.status)
  END;

-- -----------------------------------------------------------------------------
-- E) Examens finaux : colonne organization_id alignée sur Brainet Academy
-- -----------------------------------------------------------------------------
ALTER TABLE final_exams
  ADD COLUMN IF NOT EXISTS organization_id UUID;

UPDATE final_exams
SET organization_id = 'a86c13d9-2afd-4eb4-a8de-df7642878234'::uuid
WHERE organization_id IS NULL;

ALTER TABLE final_exams
  ALTER COLUMN organization_id SET DEFAULT 'a86c13d9-2afd-4eb4-a8de-df7642878234'::uuid;

-- =============================================================================
-- Fin du script consolidé
-- =============================================================================
