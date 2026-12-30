import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface LikeButtonProps {
  conversationId: string;
  count: number;
  onChanged: () => void;
}

export const LikeButton = ({ conversationId, count, onChanged }: LikeButtonProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['conversation-like', conversationId, user?.id];

  const { data: liked, isSuccess } = useQuery({
    queryKey,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('conversation_likes')
        .select('id')
        .eq('conversation_id', conversationId)
        .eq('user_id', user!.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  const toggle = useMutation({
    mutationFn: async () => {
      const { error } = liked
        ? await supabase.from('conversation_likes').delete().eq('conversation_id', conversationId).eq('user_id', user!.id)
        : await supabase.from('conversation_likes').insert({ conversation_id: conversationId, user_id: user!.id });
      if (error) throw error;
      return !liked;
    },
    onSuccess: (nowLiked) => {
      queryClient.setQueryData(queryKey, nowLiked);
      onChanged();
    },
    onError: () => {
      toast({ title: 'Erreur', description: "Votre « J'aime » n'a pas été enregistré.", variant: 'destructive' });
    },
  });

  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={!!liked}
      disabled={!isSuccess || toggle.isPending}
      onClick={() => toggle.mutate()}
    >
      <Heart className={`h-4 w-4 mr-2 ${liked ? 'fill-red-500 text-red-500' : ''}`} />
      J'aime{count > 0 ? ` (${count})` : ''}
    </Button>
  );
};
