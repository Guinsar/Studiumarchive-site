import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export const useFavorites = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setFavorites([]);
      return;
    }

    fetchFavorites();

    const channel = supabase
      .channel(`favorites-changes-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'favorites',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchFavorites();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchFavorites = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('favorites')
        .select('document_id')
        .eq('user_id', user.id);

      if (error) throw error;
      setFavorites(data?.map(f => f.document_id) || []);
    } catch (error) {
      console.error('Error fetching favorites:', error);
    }
  };


  const toggleFavorite = async (documentId: string) => {
    if (!user) {
      toast({
        title: "Connexion requise",
        description: "Connectez-vous pour ajouter des favoris",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    const isFavorited = favorites.includes(documentId);

    try {
      if (isFavorited) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('document_id', documentId);

        if (error) throw error;
        setFavorites(prev => prev.filter(id => id !== documentId));
        toast({
          title: "Retiré des favoris",
        reaction: 'suppression',
          description: "Document retiré de vos favoris",
        });
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({
            user_id: user.id,
            document_id: documentId,
          });

        if (error) throw error;
        setFavorites(prev => [...prev, documentId]);
        toast({
          title: "Ajouté aux favoris",
        reaction: 'coeur',
          description: "Document ajouté à vos favoris",
        });
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      toast({
        title: "Erreur",
        description: "Impossible de modifier les favoris",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const isFavorite = (documentId: string) => favorites.includes(documentId);

  return {
    favorites,
    loading,
    toggleFavorite,
    isFavorite,
  };
};
