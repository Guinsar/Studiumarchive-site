import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface DocumentRatingProps {
  documentId: string;
  averageRating: number;
  ratingsCount: number;
}

export const DocumentRating = ({ documentId, averageRating, ratingsCount }: DocumentRatingProps) => {
  const { user } = useAuth();
  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUserRating();
    }
  }, [user, documentId]);

  const fetchUserRating = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('ratings')
      .select('rating')
      .eq('document_id', documentId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching user rating:', error);
      return;
    }

    if (data) {
      setUserRating(data.rating);
    }
  };

  const handleRating = async (rating: number) => {
    if (!user) {
      toast({
        title: "Authentification requise",
        description: "Vous devez être connecté pour noter un document.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      if (userRating) {
        // Update existing rating
        const { error } = await supabase
          .from('ratings')
          .update({ rating })
          .eq('document_id', documentId)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        // Insert new rating
        const { error } = await supabase
          .from('ratings')
          .insert({
            document_id: documentId,
            user_id: user.id,
            rating,
          });

        if (error) throw error;
      }

      setUserRating(rating);
      toast({
        title: "Note enregistrée",
        reaction: 'note',
        description: `Vous avez donné ${rating} étoile${rating > 1 ? 's' : ''} à ce document.`,
      });
    } catch (error) {
      console.error('Error submitting rating:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer votre note.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayRating = hoveredRating || userRating || 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              aria-label={`Donner ${star} ${star > 1 ? 'étoiles' : 'étoile'} sur 5`}
              disabled={isSubmitting || !user}
              onClick={() => handleRating(star)}
              onMouseEnter={() => setHoveredRating(star)}
              onMouseLeave={() => setHoveredRating(null)}
              className="transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Star
                className={`h-5 w-5 ${
                  star <= displayRating
                    ? 'fill-academic-gold text-academic-gold'
                    : 'text-gray-300'
                }`}
              />
            </button>
          ))}
        </div>
        <div className="text-sm text-muted-foreground">
          {averageRating > 0 ? (
            <>
              {averageRating.toFixed(1)} ({ratingsCount} avis)
            </>
          ) : (
            'Pas encore noté'
          )}
        </div>
      </div>
      {userRating && (
        <p className="text-xs text-muted-foreground">
          Votre note : {userRating} étoile{userRating > 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
};
