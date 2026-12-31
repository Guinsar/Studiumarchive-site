import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Faux tant que la base ne connaît pas encore les sujets : les champs restent alors cachés. */
export const useSubjectsReady = () =>
  useQuery({
    queryKey: ['subjects-ready'],
    staleTime: 60_000,
    queryFn: async () => {
      const { error } = await supabase.from('documents').select('course').limit(1);
      if (error?.code === '42703') return false;
      if (error) throw error;
      return true;
    },
  }).data ?? false;
