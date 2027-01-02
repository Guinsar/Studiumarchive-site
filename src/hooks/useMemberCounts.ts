import { useQuery } from '@tanstack/react-query';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';

/**
 * Nombre de comptes, et ceux qui attendent une validation.
 * Les responsables n'ont pas besoin d'être validés : ils ne sont jamais en attente.
 */
export const useMemberCounts = () => {
  const { isAdmin } = useUserRole();
  return useQuery({
    queryKey: ['admin', 'member-approvals', 'counts'],
    enabled: isAdmin,
    refetchInterval: 60_000,
    queryFn: async () => {
      const [profiles, approvals, roles] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('member_approvals').select('user_id').eq('is_approved', false),
        supabase.from('user_roles').select('user_id'),
      ]);
      const error = profiles.error || approvals.error || roles.error;
      if (error) throw error;
      const staff = [...new Set(roles.data!.map((role) => role.user_id))];
      return {
        total: profiles.count ?? 0,
        staff,
        pending: approvals.data!.map((approval) => approval.user_id).filter((id) => !staff.includes(id)),
      };
    },
  });
};
