-- Read-only regression checks for the selected database security rules.
SELECT
 NOT has_column_privilege('authenticated','public.documents','is_verified','INSERT')
 AND NOT has_column_privilege('authenticated','public.documents','is_verified','UPDATE') AS certification_protected,
 NOT has_column_privilege('authenticated','public.documents','average_rating','UPDATE')
 AND NOT has_column_privilege('authenticated','public.documents','downloads_count','INSERT') AS document_totals_protected,
 has_column_privilege('authenticated','public.documents','title','INSERT')
 AND has_column_privilege('authenticated','public.documents','title','UPDATE') AS document_editing_preserved,
 NOT has_column_privilege('authenticated','public.conversations','likes_count','INSERT')
 AND NOT has_column_privilege('authenticated','public.conversations','replies_count','UPDATE') AS conversation_totals_protected,
 NOT has_column_privilege('authenticated','public.comments','created_at','INSERT')
 AND NOT has_column_privilege('authenticated','public.comments','created_at','UPDATE') AS comment_dates_protected,
 NOT has_column_privilege('authenticated','public.reports','status','INSERT')
 AND has_column_privilege('authenticated','public.reports','status','UPDATE') AS report_review_protected,
 NOT has_column_privilege('authenticated','public.reports','reporter_id','UPDATE')
 AND NOT has_column_privilege('authenticated','public.reports','document_id','UPDATE') AS report_identity_protected,
 NOT has_function_privilege('anon','public.has_role(uuid,public.app_role)','EXECUTE') AS anonymous_roles_protected,
 NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='public_profiles' AND column_name='email') AS public_emails_excluded,
 EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='collection_items' AND cmd='ALL' AND qual LIKE '%collection_id IN%' AND with_check LIKE '%collection_id IN%') AS collection_owner_checked,
 EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='ratings' AND cmd='SELECT' AND roles=ARRAY['authenticated']::name[] AND qual LIKE '%user_id%auth.uid()%') AS individual_ratings_private,
 EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='conversation_likes' AND cmd='SELECT' AND roles=ARRAY['authenticated']::name[] AND qual LIKE '%user_id%auth.uid()%') AS individual_likes_private;

-- Regression checks for member-only reads, file ownership, confirmed staff and per-member metrics.
SELECT
 NOT EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename IN ('documents','comments','conversations','conversation_messages')
    AND cmd='SELECT' AND qual='true'
 ) AS public_read_tautologies_removed,
 EXISTS (
  SELECT 1 FROM pg_trigger
  WHERE tgname='documents_file_url_must_belong_to_owner'
 ) AS document_file_owner_trigger_present,
 EXISTS (
  SELECT 1 FROM pg_trigger
  WHERE tgname='user_roles_staff_email_must_be_confirmed'
 ) AS staff_email_confirmation_trigger_present,
 NOT has_function_privilege('anon','public.increment_document_views(uuid)','EXECUTE')
 AND NOT has_function_privilege('anon','public.increment_document_downloads(uuid)','EXECUTE') AS anonymous_metrics_blocked,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='storage' AND tablename='objects'
    AND policyname='Admins can delete document files' AND cmd='DELETE'
 ) AS admin_file_cleanup_allowed;

-- Selected finding regression: reads require an owner or staff predicate.
SELECT
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='documents' AND cmd='SELECT'
    AND qual LIKE '%user_id%auth.uid()%'
    AND qual LIKE '%has_role%'
 ) AS documents_owner_or_staff_only,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='comments' AND cmd='SELECT'
    AND qual LIKE '%user_id%auth.uid()%'
    AND qual LIKE '%document_id%'
 ) AS comments_owner_scoped,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='conversations' AND cmd='SELECT'
    AND qual LIKE '%user_id%auth.uid()%'
    AND qual LIKE '%has_role%'
 ) AS conversations_owner_or_staff_only,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='conversation_messages' AND cmd='SELECT'
    AND qual LIKE '%user_id%auth.uid()%'
    AND qual LIKE '%conversation_id%'
 ) AS messages_owner_scoped;

-- Controlled collaboration: only approved members can read other members' content.
SELECT
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='documents' AND cmd='SELECT'
    AND qual LIKE '%member_approvals%' AND qual LIKE '%is_approved%'
 ) AS approved_members_can_read_documents,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='comments' AND cmd='SELECT'
    AND qual LIKE '%member_approvals%' AND qual LIKE '%is_approved%'
 ) AS approved_members_can_read_comments,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='conversations' AND cmd='SELECT'
    AND qual LIKE '%member_approvals%' AND qual LIKE '%is_approved%'
 ) AS approved_members_can_read_conversations,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='conversation_messages' AND cmd='SELECT'
    AND qual LIKE '%member_approvals%' AND qual LIKE '%is_approved%'
 ) AS approved_members_can_read_messages,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='member_approvals' AND cmd='SELECT'
    AND qual LIKE '%user_id%auth.uid()%'
 ) AS members_can_read_own_approval,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='public' AND tablename='member_approvals' AND cmd='INSERT'
    AND with_check LIKE '%has_role%admin%'
 ) AS only_admins_can_approve_members,
 EXISTS (
  SELECT 1 FROM pg_trigger WHERE tgname='member_approvals_set_audit'
 ) AS approval_audit_trigger_present;

-- Private files, parent-authorized writes, immutable ratings and profile dates.
SELECT
 (SELECT NOT b.public FROM storage.buckets b WHERE b.id = 'documents') AS document_files_private,
 EXISTS (
  SELECT 1 FROM pg_policies
  WHERE schemaname='storage' AND tablename='objects' AND cmd='SELECT'
    AND policyname='Approved members can read document files'
    AND roles=ARRAY['authenticated']::name[]
 ) AS document_file_reads_member_scoped,
 EXISTS (
  SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.proname='increment_document_views'
    AND pg_get_functiondef(p.oid) LIKE '%can_read_document%'
 ) AS view_metrics_check_document_access,
 EXISTS (
  SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.proname='increment_document_downloads'
    AND pg_get_functiondef(p.oid) LIKE '%can_read_document%'
 ) AS download_metrics_check_document_access,
 NOT has_column_privilege('authenticated','public.profiles','created_at','UPDATE')
 AND has_column_privilege('authenticated','public.profiles','full_name','UPDATE') AS profile_dates_protected,
 NOT has_column_privilege('authenticated','public.ratings','document_id','UPDATE')
 AND NOT has_column_privilege('authenticated','public.ratings','user_id','UPDATE')
 AND has_column_privilege('authenticated','public.ratings','rating','UPDATE') AS rating_identity_protected,
 EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='ratings_document_and_author_immutable') AS rating_reassignment_blocked,
 EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='profiles_created_at_immutable') AS profile_date_change_blocked;
