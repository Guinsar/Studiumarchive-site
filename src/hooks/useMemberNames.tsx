import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Noms publics des membres, à partir de leurs identifiants. */
export const useMemberNames = (ids: string[]) => {
  const unique = [...new Set(ids)].sort();
  const { data } = useQuery({
    queryKey: ['member-names', unique],
    enabled: unique.length > 0,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const { data: profiles, error } = await supabase
        .from('public_profiles')
        .select('id, full_name')
        .in('id', unique);
      if (error) throw error;
      return Object.fromEntries(profiles.map((profile) => [profile.id!, profile.full_name]));
    },
  });
  return (id: string) => data?.[id]?.trim() || 'Membre';
};
