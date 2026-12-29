CREATE OR REPLACE FUNCTION public.increment_document_views(_document_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.documents SET views_count = COALESCE(views_count,0) + 1 WHERE id = _document_id;
$$;

CREATE OR REPLACE FUNCTION public.increment_document_downloads(_document_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.documents SET downloads_count = COALESCE(downloads_count,0) + 1 WHERE id = _document_id;
$$;

GRANT EXECUTE ON FUNCTION public.increment_document_views(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_document_downloads(uuid) TO anon, authenticated;