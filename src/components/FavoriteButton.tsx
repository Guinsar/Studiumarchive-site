import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Eclat } from '@/components/animations/Eclat';
import { useRebond } from '@/hooks/useRebond';
import { useFavorites } from '@/hooks/useFavorites';
import { cn } from '@/lib/utils';

interface FavoriteButtonProps {
  documentId: string;
  variant?: 'default' | 'icon';
  className?: string;
}

export const FavoriteButton = ({ documentId, variant = 'default', className }: FavoriteButtonProps) => {
  const { isFavorite, toggleFavorite, loading } = useFavorites();
  const favorited = isFavorite(documentId);
  const { coup, auClic } = useRebond(favorited);
  const toggle = () => {
    auClic();
    toggleFavorite(documentId);
  };

  if (variant === 'icon') {
    return (
      <button
        onClick={toggle}
        disabled={loading}
        aria-label={favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        aria-pressed={favorited}
        className={cn(
          "relative p-2 rounded-full transition-all duration-200 hover:scale-110",
          favorited ? "text-red-500" : "text-muted-foreground hover:text-red-400",
          className
        )}
      >
        <Heart key={coup} className={cn("h-5 w-5", favorited && "fill-current", coup > 0 && favorited && "rebond")} />
        <Eclat coup={favorited ? coup : 0} />
      </button>
    );
  }

  return (
    <Button
      onClick={toggle}
      disabled={loading}
      variant="outline"
      className={cn(
        "border-red-400 transition-all duration-200",
        favorited 
          ? "bg-red-50 text-red-500 hover:bg-red-100" 
          : "text-red-400 hover:bg-red-50",
        className
      )}
    >
      <Heart key={coup} className={cn("h-4 w-4 mr-2", favorited && "fill-current", coup > 0 && favorited && "rebond")} />
      {favorited ? 'Favori' : 'Ajouter aux favoris'}
    </Button>
  );
};
