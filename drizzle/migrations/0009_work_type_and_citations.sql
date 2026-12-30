-- Type de travail : décide si une fiche propose une citation.
-- L'auteur le choisit au dépôt ; ensuite, seuls les responsables peuvent le corriger.
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS work_type text;
ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_work_type_check;
ALTER TABLE public.documents
  ADD CONSTRAINT documents_work_type_check CHECK (work_type IN
    ('Dissertation', 'Commentaire', 'Cas pratique', 'Exposé', 'Fiche', 'Mémoire', 'Thèse', 'Autre'));
CREATE INDEX IF NOT EXISTS idx_documents_work_type ON public.documents (work_type);
GRANT INSERT (work_type) ON public.documents TO authenticated;

CREATE OR REPLACE FUNCTION public.set_document_work_type(_document_id uuid, _work_type text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
      OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)) IS NOT TRUE THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF _work_type IS NULL THEN
    RAISE EXCEPTION 'invalid_work_type';
  END IF;
  UPDATE public.documents SET work_type = _work_type WHERE id = _document_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'document_not_found';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_document_work_type(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_document_work_type(uuid, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
