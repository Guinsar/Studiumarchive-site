import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export const useUserRole = () => {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  // Identifiant du compte dont les rôles sont connus (null : visiteur)
  const [checkedFor, setCheckedFor] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const checkRoles = async () => {
      if (!user) {
        setIsAdmin(false);
        setIsModerator(false);
        setCheckedFor(null);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id);

        if (error) throw error;

        const roles = data?.map(r => r.role) || [];
        setIsAdmin(roles.includes('admin'));
        setIsModerator(roles.includes('moderator'));
      } catch (error) {
        console.error('Error checking roles:', error);
        setIsAdmin(false);
        setIsModerator(false);
      } finally {
        setCheckedFor(user.id);
      }
    };

    checkRoles();
  }, [user]);

  const loading = authLoading || checkedFor !== (user?.id ?? null);

  return { isAdmin, isModerator, loading };
};
