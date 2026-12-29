CREATE TABLE public.member_approvals (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_approved boolean NOT NULL DEFAULT false,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.member_approvals TO authenticated;
GRANT ALL ON public.member_approvals TO service_role;

ALTER TABLE public.member_approvals ENABLE ROW LEVEL SECURITY;

CREATE INDEX member_approvals_approved_by_idx ON public.member_approvals (approved_by);

CREATE OR REPLACE FUNCTION public.create_member_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.member_approvals (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_member_approval() FROM PUBLIC, anon;

CREATE TRIGGER profiles_create_member_approval
AFTER INSERT ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.create_member_approval();

INSERT INTO public.member_approvals (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.set_member_approval_audit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role((SELECT auth.uid()), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'user_id_immutable';
  END IF;

  NEW.approved_by := (SELECT auth.uid());
  NEW.approved_at := CASE WHEN NEW.is_approved THEN now() ELSE NULL END;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER member_approvals_set_audit
BEFORE INSERT OR UPDATE ON public.member_approvals
FOR EACH ROW
EXECUTE FUNCTION public.set_member_approval_audit();

CREATE POLICY "Members can view their approval"
ON public.member_approvals
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);

CREATE POLICY "Admins can create member approvals"
ON public.member_approvals
FOR INSERT
TO authenticated
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

CREATE POLICY "Admins can update member approvals"
ON public.member_approvals
FOR UPDATE
TO authenticated
USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Documents are viewable by everyone" ON public.documents;
CREATE POLICY "Documents are viewable by everyone"
ON public.documents
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.member_approvals ma
    WHERE ma.user_id = (SELECT auth.uid())
      AND ma.is_approved
  )
);

DROP POLICY IF EXISTS "Comments are viewable by everyone" ON public.comments;
CREATE POLICY "Comments are viewable by everyone"
ON public.comments
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR document_id IN (
    SELECT d.id
    FROM public.documents d
    WHERE d.user_id = (SELECT auth.uid())
  )
  OR EXISTS (
    SELECT 1
    FROM public.member_approvals ma
    WHERE ma.user_id = (SELECT auth.uid())
      AND ma.is_approved
  )
);

DROP POLICY IF EXISTS "Conversations are viewable by everyone" ON public.conversations;
CREATE POLICY "Conversations are viewable by everyone"
ON public.conversations
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.member_approvals ma
    WHERE ma.user_id = (SELECT auth.uid())
      AND ma.is_approved
  )
);

DROP POLICY IF EXISTS "Messages are viewable by everyone" ON public.conversation_messages;
CREATE POLICY "Messages are viewable by everyone"
ON public.conversation_messages
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR conversation_id IN (
    SELECT c.id
    FROM public.conversations c
    WHERE c.user_id = (SELECT auth.uid())
  )
  OR EXISTS (
    SELECT 1
    FROM public.member_approvals ma
    WHERE ma.user_id = (SELECT auth.uid())
      AND ma.is_approved
  )
);