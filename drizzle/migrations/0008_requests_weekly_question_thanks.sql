-- 1. « Je cherche… » : demandes de travaux
CREATE TABLE IF NOT EXISTS public.document_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 200),
  details text CHECK (char_length(details) <= 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled')),
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  fulfilled_at timestamp with time zone
);
CREATE INDEX IF NOT EXISTS idx_document_requests_status ON public.document_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_document_requests_user ON public.document_requests (user_id);
ALTER TABLE public.document_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.document_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.document_requests TO authenticated;
GRANT INSERT (user_id, title, details) ON public.document_requests TO authenticated;
GRANT ALL ON public.document_requests TO service_role;

DROP POLICY IF EXISTS "Members can read requests" ON public.document_requests;
CREATE POLICY "Members can read requests" ON public.document_requests
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)
  OR EXISTS (SELECT 1 FROM public.member_approvals ma WHERE ma.user_id = (SELECT auth.uid()) AND ma.is_approved)
);

DROP POLICY IF EXISTS "Members can create their requests" ON public.document_requests;
CREATE POLICY "Members can create their requests" ON public.document_requests
FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND (
    public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
    OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.member_approvals ma WHERE ma.user_id = (SELECT auth.uid()) AND ma.is_approved)
  )
);

DROP POLICY IF EXISTS "Owners and admins can delete requests" ON public.document_requests;
CREATE POLICY "Owners and admins can delete requests" ON public.document_requests
FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()) OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

-- Un dépôt peut répondre à une demande.
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS request_id uuid REFERENCES public.document_requests(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_documents_request_id ON public.documents (request_id);
GRANT INSERT (request_id) ON public.documents TO authenticated;

-- La demande est satisfaite quand le travail est publié, pas avant.
CREATE OR REPLACE FUNCTION public.fulfill_document_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _requester uuid;
BEGIN
  IF NEW.request_id IS NULL OR NEW.status <> 'published'
     OR (TG_OP = 'UPDATE' AND OLD.status = 'published') THEN
    RETURN NEW;
  END IF;

  UPDATE public.document_requests
  SET status = 'fulfilled', document_id = NEW.id, fulfilled_at = now()
  WHERE id = NEW.request_id AND status = 'open'
  RETURNING user_id INTO _requester;

  IF _requester IS NOT NULL AND _requester <> NEW.user_id THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (_requester, 'request', 'Quelqu''un a répondu à votre demande', NEW.title, '/document/' || NEW.id::text);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.fulfill_document_request() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS documents_fulfill_request ON public.documents;
CREATE TRIGGER documents_fulfill_request
AFTER INSERT OR UPDATE OF status ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.fulfill_document_request();

CREATE OR REPLACE FUNCTION public.close_document_request(_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.document_requests
  SET status = 'fulfilled', fulfilled_at = now()
  WHERE id = _request_id AND status = 'open' AND user_id = (SELECT auth.uid());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.close_document_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.close_document_request(uuid) TO authenticated;

-- 2. Question de la semaine : une conversation épinglée par un administrateur
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS pinned_at timestamp with time zone;

CREATE OR REPLACE FUNCTION public.set_weekly_question(_conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.has_role((SELECT auth.uid()), 'admin'::public.app_role) IS NOT TRUE THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  UPDATE public.conversations SET pinned_at = NULL
  WHERE pinned_at IS NOT NULL AND id IS DISTINCT FROM _conversation_id;
  -- Un identifiant vide retire simplement la question en cours.
  IF _conversation_id IS NOT NULL THEN
    UPDATE public.conversations SET pinned_at = now() WHERE id = _conversation_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'conversation_not_found';
    END IF;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_weekly_question(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_weekly_question(uuid) TO authenticated;

-- 3. « Merci, ça m'a aidé »
CREATE TABLE IF NOT EXISTS public.document_thanks (
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (document_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_document_thanks_user ON public.document_thanks (user_id);
ALTER TABLE public.document_thanks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS thanks_count integer NOT NULL DEFAULT 0;

REVOKE ALL ON public.document_thanks FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.document_thanks TO authenticated;
GRANT INSERT (document_id, user_id) ON public.document_thanks TO authenticated;
GRANT ALL ON public.document_thanks TO service_role;

DROP POLICY IF EXISTS "Members see their own thanks" ON public.document_thanks;
CREATE POLICY "Members see their own thanks" ON public.document_thanks
FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Members can thank other authors" ON public.document_thanks;
CREATE POLICY "Members can thank other authors" ON public.document_thanks
FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.documents d
    WHERE d.id = document_id AND d.status = 'published' AND d.user_id <> (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS "Members can take back their thanks" ON public.document_thanks;
CREATE POLICY "Members can take back their thanks" ON public.document_thanks
FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_document_thanks()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _document uuid := COALESCE(NEW.document_id, OLD.document_id);
  _author uuid;
  _message text;
BEGIN
  UPDATE public.documents
  SET thanks_count = (SELECT count(*) FROM public.document_thanks t WHERE t.document_id = _document)
  WHERE id = _document
  RETURNING user_id INTO _author;

  IF TG_OP = 'INSERT' AND _author IS NOT NULL THEN
    SELECT COALESCE(NULLIF(btrim(p.full_name), ''), 'Un membre') || ' vous remercie pour « ' || d.title || ' »'
    INTO _message
    FROM public.documents d LEFT JOIN public.profiles p ON p.id = NEW.user_id
    WHERE d.id = _document;

    -- Retirer puis remettre un merci ne prévient pas l'auteur deux fois.
    INSERT INTO public.notifications (user_id, type, title, message, link)
    SELECT _author, 'thanks', 'Votre travail a aidé quelqu''un', _message, '/document/' || _document::text
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = _author AND n.type = 'thanks' AND n.message = _message
    );
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_document_thanks() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS document_thanks_changed ON public.document_thanks;
CREATE TRIGGER document_thanks_changed
AFTER INSERT OR DELETE ON public.document_thanks
FOR EACH ROW EXECUTE FUNCTION public.handle_document_thanks();
