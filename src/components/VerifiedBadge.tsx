import { BadgeCheck } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export const VerifiedBadge = ({ className = '' }: { className?: string }) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ${className}`}
      >
        <BadgeCheck className="h-3.5 w-3.5" />
        Vérifié
      </span>
    </TooltipTrigger>
    <TooltipContent>Authenticité vérifiée par un administrateur</TooltipContent>
  </Tooltip>
);
