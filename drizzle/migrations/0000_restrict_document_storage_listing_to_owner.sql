ALTER POLICY "Documents are publicly accessible" ON storage.objects
TO authenticated
USING (bucket_id = 'documents' AND owner_id = (select auth.uid()::text));
COMMENT ON POLICY "Documents are publicly accessible" ON storage.objects IS 'Only authenticated object owners may list or read storage metadata; public bucket URLs remain available for shared academic PDFs.';