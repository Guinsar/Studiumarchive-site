-- 1. Débloque les inscriptions : la fiche « en attente » peut être créée sans administrateur.
CREATE OR REPLACE FUNCTION public.set_member_approval_audit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Création automatique de la fiche « en attente » lors d'une inscription.
  IF TG_OP = 'INSERT'
     AND NEW.is_approved IS NOT TRUE
     AND NEW.approved_by IS NULL
     AND NEW.approved_at IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.has_role((SELECT auth.uid()), 'admin'::public.app_role) IS NOT TRUE THEN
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

INSERT INTO public.member_approvals (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

-- 2. Notifications : ouvre la bonne conversation au lieu d'une page introuvable.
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
      '/?tab=conversations&conversation=' || NEW.conversation_id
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
      '/?tab=conversations&conversation=' || NEW.conversation_id
    );
  END IF;

  RETURN NEW;
END;
$$;

UPDATE public.notifications
SET link = replace(link, '/conversation/', '/?tab=conversations&conversation=')
WHERE link LIKE '/conversation/%';

-- 3. Rend privé le dossier des PDF (l'application utilise des liens temporaires signés).
UPDATE storage.buckets SET public = false WHERE id = 'documents';
