import { Badge } from '@/components/ui/badge';
import { isPublished, STATUS_LABELS } from '@/lib/documentStatus';

const STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 border-transparent',
  rejected: 'bg-red-100 text-red-800 border-transparent',
};

/** N'affiche rien pour un travail publié. */
export const DocumentStatusBadge = ({ status }: { status?: string | null }) =>
  isPublished({ status }) ? null : (
    <Badge variant="outline" className={`shrink-0 ${STYLES[status!] ?? ''}`}>{STATUS_LABELS[status!] ?? status}</Badge>
  );
