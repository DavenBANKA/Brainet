-- Les communautés créées hors organisation ont organization_id = NULL.
-- L'ancien trigger préparait malgré tout un INSERT dont les types historiques
-- (UUID/VARCHAR) pouvaient être incompatibles, même lorsqu'aucune ligne ne
-- devait être insérée. Sortir avant l'INSERT évite cette erreur 42804.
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

  INSERT INTO public.student_notifications
    (student_id, organization_id, group_id, type, title, message)
  SELECT
    s.id::text,
    NEW.organization_id::text,
    NEW.id,
    'group_invitation',
    'Nouveau groupe disponible : ' || NEW.name,
    'L''entreprise a créé un nouveau groupe. Souhaitez-vous le rejoindre ?'
  FROM public.students s
  WHERE s.organization_id::text = NEW.organization_id::text;

  RETURN NEW;
END;
$$;
