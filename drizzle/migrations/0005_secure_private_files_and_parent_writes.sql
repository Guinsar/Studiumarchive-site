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
        OR EXISTS (
          SELECT 1
          FROM public.member_approvals ma
          WHERE ma.user_id = _user_id
            AND ma.is_approved
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_read_conversation(_user_id uuid, _conversation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = _conversation_id
      AND (
        c.user_id = _user_id
        OR public.has_role(_user_id, 'admin'::public.app_role)
        OR EXISTS (
          SELECT 1
          FROM public.member_approvals ma
          WHERE ma.user_id = _user_id
            AND ma.is_approved
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.can_read_document(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_read_conversation(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_document(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_read_conversation(uuid, uuid) TO authenticated, service_role;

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

  IF NOT public.can_read_document(_viewer_id, _document_id) THEN
    RAISE EXCEPTION 'document_not_accessible';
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

  IF NOT public.can_read_document(_downloader_id, _document_id) THEN
    RAISE EXCEPTION 'document_not_accessible';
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

REVOKE ALL ON FUNCTION public.increment_document_views(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.increment_document_downloads(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_document_views(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.increment_document_downloads(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Authenticated users can create comments" ON public.comments;
CREATE POLICY "Authenticated users can create comments"
ON public.comments
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND public.can_read_document((SELECT auth.uid()), document_id)
);

DROP POLICY IF EXISTS "Authenticated users can create likes" ON public.conversation_likes;
CREATE POLICY "Authenticated users can create likes"
ON public.conversation_likes
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND public.can_read_conversation((SELECT auth.uid()), conversation_id)
);

DROP POLICY IF EXISTS "Authenticated users can create messages" ON public.conversation_messages;
CREATE POLICY "Authenticated users can create messages"
ON public.conversation_messages
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND public.can_read_conversation((SELECT auth.uid()), conversation_id)
);

DROP POLICY IF EXISTS "Authenticated users can create ratings" ON public.ratings;
CREATE POLICY "Authenticated users can create ratings"
ON public.ratings
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND public.can_read_document((SELECT auth.uid()), document_id)
);

DROP POLICY IF EXISTS "Users can update own ratings" ON public.ratings;
CREATE POLICY "Users can update own ratings"
ON public.ratings
FOR UPDATE
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  AND public.can_read_document((SELECT auth.uid()), document_id)
)
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND public.can_read_document((SELECT auth.uid()), document_id)
);

CREATE OR REPLACE FUNCTION public.prevent_rating_reassignment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.document_id IS DISTINCT FROM OLD.document_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'rating_reassignment_forbidden';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ratings_document_and_author_immutable ON public.ratings;
CREATE TRIGGER ratings_document_and_author_immutable
BEFORE UPDATE OF document_id, user_id ON public.ratings
FOR EACH ROW
EXECUTE FUNCTION public.prevent_rating_reassignment();

REVOKE UPDATE ON public.ratings FROM PUBLIC, anon, authenticated;
GRANT UPDATE (rating) ON public.ratings TO authenticated;
GRANT ALL ON public.ratings TO service_role;

CREATE OR REPLACE FUNCTION public.update_document_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP <> 'DELETE'
     AND NOT public.can_read_document(NEW.user_id, NEW.document_id) THEN
    RAISE EXCEPTION 'document_not_accessible';
  END IF;

  UPDATE public.documents
  SET
    average_rating = (
      SELECT COALESCE(AVG(rating), 0)
      FROM public.ratings
      WHERE document_id = COALESCE(NEW.document_id, OLD.document_id)
    ),
    ratings_count = (
      SELECT COUNT(*)
      FROM public.ratings
      WHERE document_id = COALESCE(NEW.document_id, OLD.document_id)
    )
  WHERE id = COALESCE(NEW.document_id, OLD.document_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_conversation_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP <> 'DELETE'
     AND NOT public.can_read_conversation(NEW.user_id, NEW.conversation_id) THEN
    RAISE EXCEPTION 'conversation_not_accessible';
  END IF;

  UPDATE public.conversations
  SET likes_count = (
    SELECT COUNT(*)
    FROM public.conversation_likes
    WHERE conversation_id = COALESCE(NEW.conversation_id, OLD.conversation_id)
  )
  WHERE id = COALESCE(NEW.conversation_id, OLD.conversation_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_conversation_replies_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP <> 'DELETE'
     AND NOT public.can_read_conversation(NEW.user_id, NEW.conversation_id) THEN
    RAISE EXCEPTION 'conversation_not_accessible';
  END IF;

  UPDATE public.conversations
  SET replies_count = (
    SELECT COUNT(*)
    FROM public.conversation_messages
    WHERE conversation_id = COALESCE(NEW.conversation_id, OLD.conversation_id)
  )
  WHERE id = COALESCE(NEW.conversation_id, OLD.conversation_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_conversation_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  conversation_owner_id uuid;
  conversation_title text;
BEGIN
  IF NOT public.can_read_conversation(NEW.user_id, NEW.conversation_id) THEN
    RAISE EXCEPTION 'conversation_not_accessible';
  END IF;

  SELECT user_id, title INTO conversation_owner_id, conversation_title
  FROM public.conversations
  WHERE id = NEW.conversation_id;

  IF conversation_owner_id != NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      conversation_owner_id,
      'like',
      'Nouveau like',
      'Quelqu''un a aimé votre conversation "' || conversation_title || '"',
      '/conversation/' || NEW.conversation_id
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_conversation_reply()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  conversation_owner_id uuid;
  conversation_title text;
BEGIN
  IF NOT public.can_read_conversation(NEW.user_id, NEW.conversation_id) THEN
    RAISE EXCEPTION 'conversation_not_accessible';
  END IF;

  SELECT user_id, title INTO conversation_owner_id, conversation_title
  FROM public.conversations
  WHERE id = NEW.conversation_id;

  IF conversation_owner_id != NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      conversation_owner_id,
      'reply',
      'Nouvelle réponse',
      'Quelqu''un a répondu à votre conversation "' || conversation_title || '"',
      '/conversation/' || NEW.conversation_id
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_document_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  document_owner_id uuid;
  document_title text;
BEGIN
  IF NOT public.can_read_document(NEW.user_id, NEW.document_id) THEN
    RAISE EXCEPTION 'document_not_accessible';
  END IF;

  SELECT user_id, title INTO document_owner_id, document_title
  FROM public.documents
  WHERE id = NEW.document_id;

  IF document_owner_id != NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      document_owner_id,
      'comment',
      'Nouveau commentaire',
      'Quelqu''un a commenté votre document "' || document_title || '"',
      '/document/' || NEW.document_id
    );
  END IF;

  RETURN NEW;
END;
$$;

REVOKE UPDATE ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (full_name, institution, bio, avatar_url) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

CREATE OR REPLACE FUNCTION public.protect_profile_created_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'profile_created_at_immutable';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_created_at_immutable ON public.profiles;
CREATE TRIGGER profiles_created_at_immutable
BEFORE UPDATE OF created_at ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_created_at();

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

  IF NEW.file_url ~ '^https?://' THEN
    _storage_path := substring(NEW.file_url from '/storage/v1/object/public/documents/([^?]+)');
  ELSE
    _storage_path := NEW.file_url;
  END IF;

  IF _storage_path IS NULL
     OR _storage_path = ''
     OR _storage_path LIKE '/%'
     OR position('..' in _storage_path) > 0
     OR _storage_path NOT LIKE NEW.user_id::text || '/%' THEN
    RAISE EXCEPTION 'file_url_must_reference_owner_storage';
  END IF;

  NEW.file_url := _storage_path;
  RETURN NEW;
END;
$$;

UPDATE public.documents
SET file_url = substring(file_url from '/storage/v1/object/public/documents/([^?]+)')
WHERE file_url LIKE '%/storage/v1/object/public/documents/%';

COMMENT ON COLUMN public.documents.file_url IS 'Storage object path in the private documents bucket; short-lived signed URLs are generated at read time.';

DROP POLICY IF EXISTS "Documents are publicly accessible" ON storage.objects;
CREATE POLICY "Approved members can read document files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents'
  AND (
    owner_id = (SELECT auth.uid())::text
    OR (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.member_approvals ma
      WHERE ma.user_id = (SELECT auth.uid())
        AND ma.is_approved
    )
  )
);