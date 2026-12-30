import { Link } from 'react-router-dom';
import { PenLine } from 'lucide-react';

export const AuthorLink = ({ id, name }: { id: string; name: string }) => (
  <Link to={`/auteur/${id}`} className="flex items-center gap-1 font-medium text-academic-blue hover:underline">
    <PenLine className="h-4 w-4 shrink-0" />
    {name}
  </Link>
);
