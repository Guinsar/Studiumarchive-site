import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { signaler } from '@/lib/bonhommes';
import type { Scene } from '@/lib/caracteres';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { supabase } from '@/integrations/supabase/client';
import type { TrialPage } from '@/lib/trial';

/** Le procès en cours. `null` quand la base ne connaît pas encore les procès. */
export const useTrial = () => {
  const { user } = useAuth();
  const { isApproved } = useMembershipStatus();
  return useQuery({
    queryKey: ['trial', user?.id],
    enabled: !!user && isApproved,
    refetchInterval: 60_000,
    queryFn: async (): Promise<TrialPage | null> => {
      const { data, error } = await supabase.rpc('current_trial');
      if (error?.code === 'PGRST202') return null;
      if (error) throw error;
      return data as unknown as TrialPage;
    },
  });
};

const MESSAGES: Record<string, string> = {
  trial_closed: "L'audience est levée : on ne peut plus participer.",
  argument_posted: "Retirez d'abord votre argument pour changer de camp.",
  own_argument: 'Vous ne pouvez pas soutenir votre propre argument.',
  trial_already_open: 'Un procès est déjà en cours.',
  invalid_date: 'Choisissez une date située entre une heure et un mois.',
  duplicate: 'Vous avez déjà plaidé dans ce procès.',
};

/** Exécute une action du procès, puis relit la salle. */
export const useTrialAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ run }: { run: () => PromiseLike<{ error: { message: string } | null }>; success?: string; reaction?: Scene }) => {
      const { error } = await run();
      if (error) throw new Error(error.message);
    },
    onSuccess: (_, { success, reaction }) => {
      if (success) toast({ title: success, reaction });
      else if (reaction) signaler(reaction);
    },
    onError: (error) => {
      const known = Object.keys(MESSAGES).find((code) => error.message.includes(code));
      toast({
        title: 'Action non enregistrée',
        description: known ? MESSAGES[known] : 'Vérifiez votre connexion, puis réessayez.',
        variant: 'destructive',
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['trial'] }),
  });
};
