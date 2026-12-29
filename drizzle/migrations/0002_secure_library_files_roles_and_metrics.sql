ALTER POLICY "Documents are viewable by everyone" ON public.documents
  TO authenticated
  USING ((select auth.uid()) IS NOT NULL);

ALTER POLICY "Comments are viewable by everyone" ON public.comments
  TO authenticated
  USING ((select auth.uid()) IS NOT NULL);

ALTER POLICY "Conversations are viewable by everyone" ON public.conversations
  TO authenticated
  USING ((select auth.uid()) IS NOT NULL);

ALTER POLICY "Messages are viewable by everyone" ON public.conversation_messages
  TO authenticated
  USING ((select auth.uid()) IS NOT NULL);

CREATE TABLE public.document_metric_events (
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  metric text NOT NULL CHECK (metric IN ('view', 'download')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (document_id, user_id, metric)
);
GRANT ALL ON public.document_metric_events TO service_role;
REVOKE ALL ON public.document_metric_events FROM PUBLIC, anon, authenticated;
ALTER TABLE public.document_metric_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.increment_document_views(_document_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _viewer_id uuid := auth.uid();
BEGIN
  IF _viewer_id IS NULL THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  INSERT INTO public.document_metric_events (document_id, user_id, metric)
  VALUES (_document_id, _viewer_id, 'view')
  ON CONFLICT (document_id, user_id, metric) DO NOTHING;

  IF FOUND THEN
    UPDATE public.documents
    SET views_count = COALESCE(views_count, 0) + 1
    WHERE id = _document_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_document_downloads(_document_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _downloader_id uuid := auth.uid();
BEGIN
  IF _downloader_id IS NULL THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  INSERT INTO public.document_metric_events (document_id, user_id, metric)
  VALUES (_document_id, _downloader_id, 'download')
  ON CONFLICT (document_id, user_id, metric) DO NOTHING;

  IF FOUND THEN
    UPDATE public.documents
    SET downloads_count = COALESCE(downloads_count, 0) + 1
    WHERE id = _document_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_document_views(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.increment_document_downloads(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_document_views(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.increment_document_downloads(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_document_file_ownership()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  _storage_path text;
BEGIN
  IF NEW.file_url IS NULL THEN
    RETURN NEW;
  END IF;

  _storage_path := substring(NEW.file_url from '/storage/v1/object/public/documents/([^?]+)');
  IF NEW.file_url !~ '^https://[^/]+/storage/v1/object/public/documents/[^?]+'
     OR _storage_path IS NULL
     OR _storage_path = ''
     OR position('..' in _storage_path) > 0
     OR _storage_path NOT LIKE NEW.user_id::text || '/%' THEN
    RAISE EXCEPTION 'file_url_must_reference_owner_storage';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER documents_file_url_must_belong_to_owner
BEFORE INSERT OR UPDATE OF file_url, user_id ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.validate_document_file_ownership();

CREATE OR REPLACE FUNCTION public.require_confirmed_staff_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _confirmed_at timestamp with time zone;
BEGIN
  IF NEW.role IN ('admin', 'moderator') THEN
    SELECT email_confirmed_at INTO _confirmed_at
    FROM auth.users
    WHERE id = NEW.user_id;

    IF _confirmed_at IS NULL THEN
      RAISE EXCEPTION 'staff_email_not_confirmed';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER user_roles_staff_email_must_be_confirmed
BEFORE INSERT OR UPDATE OF user_id, role ON public.user_roles
FOR EACH ROW
EXECUTE FUNCTION public.require_confirmed_staff_email();

CREATE OR REPLACE FUNCTION public.assign_moderator_by_email(_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _user_id uuid;
  _role_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  SELECT id INTO _user_id
  FROM auth.users
  WHERE lower(email) = lower(btrim(_email))
    AND email_confirmed_at IS NOT NULL;

  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'email_not_confirmed';
  END IF;

  SELECT id INTO _role_id
  FROM public.user_roles
  WHERE user_id = _user_id
    AND role = 'moderator'::public.app_role;

  IF _role_id IS NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, 'moderator'::public.app_role)
    RETURNING id INTO _role_id;
  END IF;

  RETURN _role_id;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_moderator_by_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assign_moderator_by_email(text) TO authenticated, service_role;

CREATE POLICY "Admins can delete document files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents'
  AND public.has_role(auth.uid(), 'admin'::public.app_role)
);
