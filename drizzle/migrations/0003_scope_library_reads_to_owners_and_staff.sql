ALTER POLICY "Documents are viewable by everyone" ON public.documents
  USING (
    user_id = (select auth.uid())
    OR public.has_role((select auth.uid()), 'admin'::public.app_role)
    OR public.has_role((select auth.uid()), 'moderator'::public.app_role)
  );

ALTER POLICY "Comments are viewable by everyone" ON public.comments
  USING (
    user_id = (select auth.uid())
    OR public.has_role((select auth.uid()), 'admin'::public.app_role)
    OR document_id IN (
      SELECT d.id
      FROM public.documents d
      WHERE d.user_id = (select auth.uid())
    )
  );

ALTER POLICY "Conversations are viewable by everyone" ON public.conversations
  USING (
    user_id = (select auth.uid())
    OR public.has_role((select auth.uid()), 'admin'::public.app_role)
  );

ALTER POLICY "Messages are viewable by everyone" ON public.conversation_messages
  USING (
    user_id = (select auth.uid())
    OR public.has_role((select auth.uid()), 'admin'::public.app_role)
    OR conversation_id IN (
      SELECT c.id
      FROM public.conversations c
      WHERE c.user_id = (select auth.uid())
    )
  );
