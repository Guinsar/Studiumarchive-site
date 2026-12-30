-- L'auteur peut corriger le type de son travail.
-- S'il en fait un mémoire ou une thèse, donc un travail citable, il repasse en validation.
CREATE OR REPLACE FUNCTION public.set_document_work_type(_document_id uuid, _work_type text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _user uuid := (SELECT auth.uid());
  _is_staff boolean := COALESCE(
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role), false);
  _doc public.documents%ROWTYPE;
BEGIN
  IF _work_type IS NULL THEN
    RAISE EXCEPTION 'invalid_work_type';
  END IF;

  SELECT * INTO _doc FROM public.documents WHERE id = _document_id FOR UPDATE;
  IF NOT _is_staff AND (_user IS NULL OR _doc.user_id IS DISTINCT FROM _user) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF _doc.id IS NULL THEN
    RAISE EXCEPTION 'document_not_found';
  END IF;
  IF _doc.work_type IS NOT DISTINCT FROM _work_type THEN
    RETURN;
  END IF;

  IF NOT _is_staff AND _doc.status = 'published' AND _work_type IN ('Mémoire', 'Thèse') THEN
    UPDATE public.documents
    SET work_type = _work_type, status = 'pending', review_note = NULL, reviewed_by = NULL, reviewed_at = NULL,
        is_verified = false, verified_by = NULL, verified_at = NULL
    WHERE id = _document_id;

    INSERT INTO public.notifications (user_id, type, title, message, link)
    SELECT DISTINCT r.user_id, 'review', 'Travail à valider', _doc.title, '/admin'
    FROM public.user_roles r
    WHERE r.role = 'admin'::public.app_role;
  ELSE
    UPDATE public.documents SET work_type = _work_type WHERE id = _document_id;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_document_work_type(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_document_work_type(uuid, text) TO authenticated;
