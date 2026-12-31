import { useQuery } from '@tanstack/react-query';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';

/** Comptes qui attendent une validation. Les responsables n'en ont pas besoin, donc ils n'y figurent pas. */
export const usePendingMembers = () => {
  const { isAdmin } = useUserRole();
  return useQuery({
    queryKey: ['admin', 'member-approvals', 'pending'],
    enabled: isAdmin,
    refetchInterval: 60_000,
    queryFn: async () => {
      const [approvals, roles] = await Promise.all([
        supabase.from('member_approvals').select('user_id').eq('is_approved', false),
        supabase.from('user_roles').select('user_id'),
      ]);
      const error = approvals.error || roles.error;
      if (error) throw error;
      const staff = new Set(roles.data!.map((role) => role.user_id));
      return approvals.data!.map((approval) => approval.user_id).filter((id) => !staff.has(id));
    },
  });
};
