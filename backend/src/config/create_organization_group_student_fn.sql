-- =============================================================================
-- À exécuter dans Supabase → SQL Editor (tout le bloc, une fois).
-- Corrige l’erreur 42804 sur organization_id et expose une RPC pour le backend.
-- Après exécution : Settings → API → « Reload schema » si la RPC n’apparaît pas.
-- =============================================================================

-- Ancienne signature (uuid) si vous aviez déjà exécuté une version précédente
DROP FUNCTION IF EXISTS public.create_organization_group_student(text, text, text, uuid);

-- 1) organization_groups.organization_id : nullable + sans DEFAULT (souvent '' implicite → 42804 uuid/varchar)
ALTER TABLE public.organization_groups
  ALTER COLUMN organization_id DROP NOT NULL;

ALTER TABLE public.organization_groups
  ALTER COLUMN organization_id DROP DEFAULT;

-- 2) student_groups.organization_id (adhésion polymorphe) : même symptôme si DEFAULT / NOT NULL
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

-- 3) Trigger historique (migration_groups_system.sql) : après INSERT il notifie toute l’org.
--    Si organization_id est NULL (groupe créé par un étudiant hors entreprise), ne rien faire.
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

-- 4) Fonction : INSERT côté PostgreSQL (contourne PostgREST / casts implicites)
--    p_created_by en TEXT : on convertit en uuid seulement si le format est valide.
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

  -- Ne pas lister organization_id : si DEFAULT toxique existe encore, CAST(NULL) peut mal se typer via certains chemins.
  -- Après DROP DEFAULT ci-dessus, colonne omise = NULL en base.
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
