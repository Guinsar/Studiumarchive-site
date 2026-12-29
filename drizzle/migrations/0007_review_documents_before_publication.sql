-- Validation des travaux avant publication.
-- Les documents déjà déposés restent publiés ; les suivants attendent un accord.
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS review_note text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamp with time zone;
ALTER TABLE public.documents ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_status_check;
ALTER TABLE public.documents
  ADD CONSTRAINT documents_status_check CHECK (status IN ('pending', 'published', 'rejected'));
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents (status);
CREATE INDEX IF NOT EXISTS idx_documents_file_url ON public.documents (file_url);

-- Le statut est toujours décidé ici, jamais par le navigateur.
CREATE OR REPLACE FUNCTION public.set_document_submission_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _is_staff boolean := COALESCE(
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role), false);
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.status := CASE WHEN _is_staff THEN 'published' ELSE 'pending' END;
    NEW.review_note := NULL;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
  ELSIF NOT _is_staff
    AND (OLD.status = 'rejected' OR NEW.file_url IS DISTINCT FROM OLD.file_url) THEN
    -- Un travail refusé puis corrigé, ou un fichier remplacé, repasse en attente.
    NEW.status := 'pending';
    NEW.review_note := NULL;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.is_verified := false;
    NEW.verified_by := NULL;
    NEW.verified_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_document_submission_status() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS documents_set_submission_status ON public.documents;
CREATE TRIGGER documents_set_submission_status
BEFORE INSERT OR UPDATE OF title, description, domain, level, institution, year, keywords, file_url
ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.set_document_submission_status();

-- Prévient les administrateurs qu'un travail attend.
CREATE OR REPLACE FUNCTION public.notify_pending_document()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'pending' AND (TG_OP = 'INSERT' OR OLD.status <> 'pending') THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    SELECT DISTINCT r.user_id, 'review', 'Travail à valider', NEW.title, '/admin'
    FROM public.user_roles r
    WHERE r.role = 'admin'::public.app_role;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_pending_document() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS documents_notify_pending ON public.documents;
CREATE TRIGGER documents_notify_pending
AFTER INSERT OR UPDATE OF title, description, domain, level, institution, year, keywords, file_url
ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.notify_pending_document();

-- Accepter ou refuser un travail (administrateurs et intervenants).
CREATE OR REPLACE FUNCTION public.review_document(_document_id uuid, _status text, _note text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _reviewer uuid := (SELECT auth.uid());
  _author uuid;
  _title text;
BEGIN
  IF (public.has_role(_reviewer, 'admin'::public.app_role)
      OR public.has_role(_reviewer, 'moderator'::public.app_role)) IS NOT TRUE THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF _status IS NULL OR _status NOT IN ('published', 'rejected') THEN
    RAISE EXCEPTION 'invalid_status';
  END IF;
  IF _status = 'rejected' AND NULLIF(btrim(_note), '') IS NULL THEN
    RAISE EXCEPTION 'note_required';
  END IF;

  UPDATE public.documents
  SET status = _status,
      review_note = CASE WHEN _status = 'rejected' THEN btrim(_note) END,
      reviewed_by = _reviewer,
      reviewed_at = now()
  WHERE id = _document_id
  RETURNING user_id, title INTO _author, _title;

  IF _author IS NULL THEN
    RAISE EXCEPTION 'document_not_found';
  END IF;

  IF _author <> _reviewer THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      _author,
      'review',
      CASE WHEN _status = 'published' THEN 'Travail publié' ELSE 'Travail à corriger' END,
      CASE WHEN _status = 'published' THEN _title ELSE _title || ' : ' || btrim(_note) END,
      CASE WHEN _status = 'published' THEN '/document/' || _document_id::text ELSE '/dashboard' END
    );
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.review_document(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_document(uuid, text, text) TO authenticated;

-- Les membres validés ne lisent que les travaux publiés.
CREATE OR REPLACE FUNCTION public.can_read_document(_user_id uuid, _document_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.documents d
    WHERE d.id = _document_id
      AND (
        d.user_id = _user_id
        OR public.has_role(_user_id, 'admin'::public.app_role)
        OR public.has_role(_user_id, 'moderator'::public.app_role)
        OR (d.status = 'published' AND EXISTS (
          SELECT 1
          FROM public.member_approvals ma
          WHERE ma.user_id = _user_id
            AND ma.is_approved
        ))
      )
  );
$$;

DROP POLICY IF EXISTS "Documents are viewable by everyone" ON public.documents;
CREATE POLICY "Documents are viewable by everyone"
ON public.documents
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)
  OR (status = 'published' AND EXISTS (
    SELECT 1
    FROM public.member_approvals ma
    WHERE ma.user_id = (SELECT auth.uid())
      AND ma.is_approved
  ))
);

-- Même règle pour les fichiers PDF.
DROP POLICY IF EXISTS "Approved members can read document files" ON storage.objects;
CREATE POLICY "Approved members can read document files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents'
  AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.documents d
      WHERE d.file_url = objects.name
        AND d.status = 'published'
    )
  )
);

-- Un PDF accepté ne peut plus être échangé discrètement contre un autre.
DROP POLICY IF EXISTS "Users can update their own documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own documents" ON storage.objects;
CREATE POLICY "Users can delete their own documents"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND NOT EXISTS (
    SELECT 1
    FROM public.documents d
    WHERE d.file_url = objects.name
  )
);
