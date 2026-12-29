CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT _user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;
ALTER POLICY "Admins can create official documents" ON public.documents TO authenticated;
ALTER POLICY "Admins can delete any document" ON public.documents TO authenticated;
ALTER POLICY "Admins can update any document" ON public.documents TO authenticated;
ALTER POLICY "Admins can manage roles" ON public.user_roles TO authenticated;
ALTER POLICY "Admins can view all roles" ON public.user_roles TO authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

ALTER POLICY "Profiles are viewable by everyone" ON public.profiles TO authenticated
USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE VIEW public.public_profiles WITH (security_barrier=true) AS
SELECT id, full_name, institution, bio, avatar_url FROM public.profiles;
REVOKE ALL ON public.public_profiles FROM PUBLIC;
GRANT SELECT ON public.public_profiles TO anon, authenticated;
COMMENT ON VIEW public.public_profiles IS 'Deliberately exposes only public author fields; email and private profile fields are never selected. Owner-executed to preserve public author pages while base-table RLS protects emails.';

ALTER POLICY "Owners manage their collection items" ON public.collection_items
USING (user_id = (select auth.uid()) AND collection_id IN (SELECT id FROM public.collections WHERE user_id = (select auth.uid())))
WITH CHECK (user_id = (select auth.uid()) AND collection_id IN (SELECT id FROM public.collections WHERE user_id = (select auth.uid())));

REVOKE INSERT, UPDATE ON public.documents FROM PUBLIC, anon, authenticated;
GRANT INSERT (user_id,title,description,domain,level,institution,year,keywords,file_url) ON public.documents TO authenticated;
GRANT UPDATE (title,description,domain,level,institution,year,keywords,file_url) ON public.documents TO authenticated;
REVOKE INSERT, UPDATE ON public.conversations FROM PUBLIC, anon, authenticated;
GRANT INSERT (user_id,title,description,category,tags) ON public.conversations TO authenticated;
GRANT UPDATE (title,description,category,tags) ON public.conversations TO authenticated;
REVOKE INSERT, UPDATE ON public.comments FROM PUBLIC, anon, authenticated;
GRANT INSERT (document_id,user_id,content) ON public.comments TO authenticated;
GRANT UPDATE (content) ON public.comments TO authenticated;
REVOKE INSERT, UPDATE ON public.reports FROM PUBLIC, anon, authenticated;
GRANT INSERT (document_id,reporter_id,reason,details) ON public.reports TO authenticated;
GRANT UPDATE (status,resolution_note,resolved_by,resolved_at) ON public.reports TO authenticated;
ALTER POLICY "Users can create their own reports" ON public.reports
WITH CHECK (reporter_id = (select auth.uid()) AND status = 'pending' AND resolution_note IS NULL AND resolved_by IS NULL AND resolved_at IS NULL);

ALTER POLICY "Ratings are viewable by everyone" ON public.ratings TO authenticated USING (user_id = (select auth.uid()));
ALTER POLICY "Likes are viewable by everyone" ON public.conversation_likes TO authenticated USING (user_id = (select auth.uid()));
