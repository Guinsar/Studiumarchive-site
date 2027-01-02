import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { libraryUrlForTag, type TagVariant } from '@/lib/tags';
import { workTypeLabel } from '@/lib/workTypes';
import { cn } from '@/lib/utils';

interface ClickableTagProps {
  tag: string;
  /** Par défaut, le tag ouvre la bibliothèque avec le filtre correspondant. */
  onClick?: (tag: string) => void;
  variant?: TagVariant;
  className?: string;
}

export const ClickableTag = ({ tag, onClick, variant = 'default', className }: ClickableTagProps) => {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) onClick(tag);
    else navigate(libraryUrlForTag(tag, variant));
  };

  const variantStyles = {
    default: 'border-slate-300 text-academic-slate hover:bg-muted hover:border-slate-400',
    domain: 'bg-academic-blue/10 text-academic-blue hover:bg-academic-blue/20 border-transparent',
    level: 'bg-academic-blue/10 text-academic-blue hover:bg-academic-blue/20 border-transparent',
    course: 'bg-[#1e2a5e] text-white hover:bg-[#1e3a8a] border-transparent',
    type: 'bg-[#ffc93c] text-[#1e2a5e] hover:bg-[#ffd666] border-transparent',
  };

  return (
    <Badge
      variant="outline"
      onClick={handleClick}
      className={cn(
        "cursor-pointer rounded-[2px_8px_2px_8px] px-3 py-1 transition-colors",
        variantStyles[variant],
        className
      )}
    >
      {variant === 'type' ? workTypeLabel(tag) : tag}
    </Badge>
  );
};
