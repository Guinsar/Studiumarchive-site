CREATE OR REPLACE FUNCTION public.set_document_verification(_document_id uuid, _verified boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'moderator'::app_role)) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  UPDATE public.documents
  SET is_verified = _verified,
      verified_at = CASE WHEN _verified THEN now() ELSE NULL END,
      verified_by = CASE WHEN _verified THEN auth.uid() ELSE NULL END
  WHERE id = _document_id;
END;
$$;

REVOKE ALL ON FUNCTION public.set_document_verification(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_document_verification(uuid, boolean) TO authenticated;