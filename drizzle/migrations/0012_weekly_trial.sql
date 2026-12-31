-- Le procès de la semaine : une question, deux camps, un argument par membre, un verdict à la date prévue.
-- Les tables ne sont pas lisibles directement : tout passe par les fonctions, pour que les votes restent secrets.
CREATE TABLE IF NOT EXISTS public.trials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL CHECK (char_length(btrim(question)) BETWEEN 10 AND 200),
  context text CHECK (char_length(context) <= 800),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  ends_at timestamp with time zone NOT NULL
);
CREATE TABLE IF NOT EXISTS public.trial_votes (
  trial_id uuid NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  side text NOT NULL CHECK (side IN ('pour', 'contre')),
  PRIMARY KEY (trial_id, user_id)
);
CREATE TABLE IF NOT EXISTS public.trial_arguments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id uuid NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  side text NOT NULL CHECK (side IN ('pour', 'contre')),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 20 AND 600),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (trial_id, user_id)
);
CREATE TABLE IF NOT EXISTS public.trial_argument_supports (
  argument_id uuid NOT NULL REFERENCES public.trial_arguments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (argument_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_trials_created_at ON public.trials (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trial_votes_user ON public.trial_votes (user_id);
CREATE INDEX IF NOT EXISTS idx_trial_arguments_user ON public.trial_arguments (user_id);
CREATE INDEX IF NOT EXISTS idx_trial_supports_user ON public.trial_argument_supports (user_id);

ALTER TABLE public.trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_arguments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_argument_supports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.trials, public.trial_votes, public.trial_arguments, public.trial_argument_supports
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.trials, public.trial_votes, public.trial_arguments, public.trial_argument_supports TO service_role;

-- Membre validé ou responsable ; sinon, refus.
CREATE OR REPLACE FUNCTION public.require_trial_member()
RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE _user uuid := (SELECT auth.uid());
BEGIN
  IF _user IS NULL OR NOT COALESCE(
    public.has_role(_user, 'admin'::public.app_role)
    OR public.has_role(_user, 'moderator'::public.app_role)
    OR EXISTS (SELECT 1 FROM public.member_approvals ma WHERE ma.user_id = _user AND ma.is_approved), false) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  RETURN _user;
END;
$$;

-- Le procès le plus récent, et les verdicts passés. Les voix restent cachées tant qu'on n'a pas choisi son camp.
CREATE OR REPLACE FUNCTION public.current_trial()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  _user uuid := public.require_trial_member();
  _trial public.trials%ROWTYPE;
  _vote text;
  _pour integer;
  _contre integer;
  _ended boolean;
  _arguments jsonb;
  _past jsonb;
BEGIN
  SELECT * INTO _trial FROM public.trials ORDER BY created_at DESC LIMIT 1;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', p.id, 'question', p.question, 'pour', p.pour, 'contre', p.contre)
         ORDER BY p.created_at DESC), '[]'::jsonb)
  INTO _past
  FROM (
    SELECT t.id, t.question, t.created_at,
      count(*) FILTER (WHERE v.side = 'pour') AS pour,
      count(*) FILTER (WHERE v.side = 'contre') AS contre
    FROM public.trials t LEFT JOIN public.trial_votes v ON v.trial_id = t.id
    WHERE t.id IS DISTINCT FROM _trial.id
    GROUP BY t.id ORDER BY t.created_at DESC LIMIT 10
  ) p;
  IF _trial.id IS NULL THEN
    RETURN jsonb_build_object('trial', NULL, 'past', _past);
  END IF;

  _ended := _trial.ends_at <= now();
  SELECT side INTO _vote FROM public.trial_votes WHERE trial_id = _trial.id AND user_id = _user;
  SELECT count(*) FILTER (WHERE side = 'pour'), count(*) FILTER (WHERE side = 'contre')
  INTO _pour, _contre FROM public.trial_votes WHERE trial_id = _trial.id;

  SELECT COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.supports DESC, a.created_at), '[]'::jsonb) INTO _arguments
  FROM (
    SELECT ar.id, ar.user_id, ar.side, ar.content, ar.created_at,
      (SELECT count(*) FROM public.trial_argument_supports s WHERE s.argument_id = ar.id) AS supports,
      EXISTS (SELECT 1 FROM public.trial_argument_supports s WHERE s.argument_id = ar.id AND s.user_id = _user) AS supported
    FROM public.trial_arguments ar WHERE ar.trial_id = _trial.id
  ) a;

  RETURN jsonb_build_object(
    'trial', jsonb_build_object(
      'id', _trial.id, 'question', _trial.question, 'context', _trial.context, 'ends_at', _trial.ends_at,
      'ended', _ended, 'my_vote', _vote, 'voters', _pour + _contre,
      'pour', CASE WHEN _ended OR _vote IS NOT NULL THEN _pour END,
      'contre', CASE WHEN _ended OR _vote IS NOT NULL THEN _contre END,
      'arguments', _arguments),
    'past', _past);
END;
$$;

CREATE OR REPLACE FUNCTION public.open_trial(_question text, _context text, _ends_at timestamp with time zone)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE _user uuid := (SELECT auth.uid());
BEGIN
  IF public.has_role(_user, 'admin'::public.app_role) IS NOT TRUE THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF _ends_at IS NULL OR _ends_at < now() + interval '1 hour' OR _ends_at > now() + interval '31 days' THEN
    RAISE EXCEPTION 'invalid_date';
  END IF;
  LOCK TABLE public.trials IN SHARE ROW EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM public.trials WHERE ends_at > now()) THEN
    RAISE EXCEPTION 'trial_already_open';
  END IF;
  INSERT INTO public.trials (question, context, created_by, ends_at)
  VALUES (btrim(_question), NULLIF(btrim(_context), ''), _user, _ends_at);

  INSERT INTO public.notifications (user_id, type, title, message, link)
  SELECT ma.user_id, 'trial', 'Un nouveau procès est ouvert', btrim(_question), '/?tab=trial'
  FROM public.member_approvals ma WHERE ma.is_approved AND ma.user_id <> _user;
END;
$$;

-- Rendre le verdict tout de suite, ou annuler le procès.
CREATE OR REPLACE FUNCTION public.close_trial(_trial_id uuid, _delete boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
BEGIN
  IF public.has_role((SELECT auth.uid()), 'admin'::public.app_role) IS NOT TRUE THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF _delete THEN
    DELETE FROM public.trials WHERE id = _trial_id;
  ELSE
    UPDATE public.trials SET ends_at = now() WHERE id = _trial_id AND ends_at > now();
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.vote_trial(_trial_id uuid, _side text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE _user uuid := public.require_trial_member();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.trials WHERE id = _trial_id AND ends_at > now()) THEN
    RAISE EXCEPTION 'trial_closed';
  END IF;
  -- On ne change pas de camp en laissant son argument dans l'autre.
  IF EXISTS (SELECT 1 FROM public.trial_arguments WHERE trial_id = _trial_id AND user_id = _user AND side <> _side) THEN
    RAISE EXCEPTION 'argument_posted';
  END IF;
  INSERT INTO public.trial_votes (trial_id, user_id, side) VALUES (_trial_id, _user, _side)
  ON CONFLICT (trial_id, user_id) DO UPDATE SET side = EXCLUDED.side;
END;
$$;

CREATE OR REPLACE FUNCTION public.plead_trial(_trial_id uuid, _content text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  _user uuid := public.require_trial_member();
  _side text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.trials WHERE id = _trial_id AND ends_at > now()) THEN
    RAISE EXCEPTION 'trial_closed';
  END IF;
  SELECT side INTO _side FROM public.trial_votes WHERE trial_id = _trial_id AND user_id = _user;
  IF _side IS NULL THEN
    RAISE EXCEPTION 'vote_first';
  END IF;
  INSERT INTO public.trial_arguments (trial_id, user_id, side, content)
  VALUES (_trial_id, _user, _side, btrim(_content));
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_trial_argument(_argument_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE _user uuid := public.require_trial_member();
BEGIN
  DELETE FROM public.trial_arguments
  WHERE id = _argument_id
    AND (user_id = _user
      OR public.has_role(_user, 'admin'::public.app_role)
      OR public.has_role(_user, 'moderator'::public.app_role));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.support_trial_argument(_argument_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  _user uuid := public.require_trial_member();
  _author uuid;
BEGIN
  SELECT a.user_id INTO _author
  FROM public.trial_arguments a JOIN public.trials t ON t.id = a.trial_id
  WHERE a.id = _argument_id AND t.ends_at > now();
  IF _author IS NULL THEN
    RAISE EXCEPTION 'trial_closed';
  END IF;
  IF _author = _user THEN
    RAISE EXCEPTION 'own_argument';
  END IF;
  DELETE FROM public.trial_argument_supports WHERE argument_id = _argument_id AND user_id = _user;
  IF NOT FOUND THEN
    INSERT INTO public.trial_argument_supports (argument_id, user_id) VALUES (_argument_id, _user)
    ON CONFLICT DO NOTHING;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.require_trial_member() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.current_trial() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.open_trial(text, text, timestamp with time zone) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.close_trial(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.vote_trial(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.plead_trial(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remove_trial_argument(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.support_trial_argument(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_trial(), public.open_trial(text, text, timestamp with time zone),
  public.close_trial(uuid, boolean), public.vote_trial(uuid, text), public.plead_trial(uuid, text),
  public.remove_trial_argument(uuid), public.support_trial_argument(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
