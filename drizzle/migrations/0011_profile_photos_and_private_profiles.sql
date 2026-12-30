-- Profils réservés aux membres validés, comme l'annonce la page « Règles et confidentialité ».
-- La vue s'exécute avec les droits de son propriétaire : ce filtre décide seul des lignes visibles.
CREATE OR REPLACE VIEW public.public_profiles WITH (security_barrier=true) AS
SELECT p.id, p.full_name, p.institution, p.bio, p.avatar_url
FROM public.profiles p
WHERE p.id = (SELECT auth.uid())
   OR EXISTS (
     SELECT 1 FROM public.member_approvals ma
     WHERE ma.user_id = (SELECT auth.uid()) AND ma.is_approved
   )
   OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
   OR (SELECT public.has_role((SELECT auth.uid()), 'moderator'::public.app_role));
REVOKE ALL ON public.public_profiles FROM PUBLIC, anon;
GRANT SELECT ON public.public_profiles TO authenticated;

-- Photo de profil : une petite image enregistrée dans le profil, jamais une adresse extérieure.
REVOKE UPDATE (avatar_url) ON public.profiles FROM authenticated;

CREATE OR REPLACE FUNCTION public.set_profile_photo(_photo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF _photo IS NOT NULL
     AND (length(_photo) > 60000 OR _photo !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$') THEN
    RAISE EXCEPTION 'invalid_photo';
  END IF;
  UPDATE public.profiles SET avatar_url = _photo WHERE id = (SELECT auth.uid());
END;
$$;
REVOKE ALL ON FUNCTION public.set_profile_photo(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_profile_photo(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
