import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useUserRole } from './useUserRole';

export const useMembershipStatus = () => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isModerator, loading: roleLoading } = useUserRole();

  const { data, isLoading, error } = useQuery({
    queryKey: ['membership-status', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: approval, error: approvalError } = await supabase
        .from('member_approvals')
        .select('is_approved, approved_at')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (approvalError) throw approvalError;
      return approval;
    },
  });

  const isStaff = isAdmin || isModerator;

  return {
    isApproved: isStaff || data?.is_approved === true,
    isStaff,
    approvedAt: data?.approved_at ?? null,
    loading: authLoading || roleLoading || (!!user && isLoading),
    error,
  };
};
