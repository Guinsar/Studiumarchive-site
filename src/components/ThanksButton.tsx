import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HeartHandshake } from 'lucide-react';
import { Eclat } from '@/components/animations/Eclat';
import { useRebond } from '@/hooks/useRebond';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ThanksButtonProps {
  documentId: string;
  authorId: string;
  count: number;
  onChanged: (count: number) => void;
}

/** « Merci, ça m'a aidé » ; l'auteur voit le total sans pouvoir se remercier. */
export const ThanksButton = ({ documentId, authorId, count, onChanged }: ThanksButtonProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['document-thanks', documentId, user?.id];
  const isAuthor = user?.id === authorId;

  const { data: thanked, isSuccess } = useQuery({
    queryKey,
    enabled: !!user && !isAuthor,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_thanks')
        .select('document_id')
        .eq('document_id', documentId)
        .eq('user_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  const { coup, auClic } = useRebond(!!thanked);
  const toggle = useMutation({
    mutationFn: async () => {
      const { error } = thanked
        ? await supabase.from('document_thanks').delete().eq('document_id', documentId).eq('user_id', user!.id)
        : await supabase.from('document_thanks').insert({ document_id: documentId, user_id: user!.id });
      if (error) throw error;
      return !thanked;
    },
    onSuccess: (now) => {
      queryClient.setQueryData(queryKey, now);
      onChanged(Math.max(0, count + (now ? 1 : -1)));
      if (now) toast({ title: 'Merci transmis', reaction: 'coeur', description: "L'auteur vient d'être prévenu." });
    },
    onError: () => toast({ title: 'Erreur', description: "Votre merci n'a pas été enregistré.", variant: 'destructive' }),
  });

  const total = count > 0 && (
    <p className="text-sm text-academic-slate">
      Ce travail a aidé {count} {count > 1 ? 'personnes' : 'personne'}.
    </p>
  );
  if (isAuthor || !isSuccess) return total || null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        aria-pressed={thanked}
        disabled={toggle.isPending}
        onClick={() => {
          auClic();
          toggle.mutate();
        }}
        className={`relative inline-flex items-center forme-feuille gap-2 px-5 py-2.5 font-semibold transition-colors ${
          thanked ? 'bg-[#047857] text-white' : 'bg-[#ffc93c] text-[#1e2a5e] hover:bg-[#ffb800]'
        }`}
      >
        <HeartHandshake key={coup} className={`h-5 w-5 ${coup > 0 && thanked ? 'rebond' : ''}`} />
        {thanked ? 'Vous avez dit merci' : "Merci, ça m'a aidé"}
        <Eclat coup={thanked ? coup : 0} />
      </button>
      {total}
    </div>
  );
};
