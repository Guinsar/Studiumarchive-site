import { Link } from 'react-router-dom';
import { MemberAvatar } from '@/components/MemberAvatar';

export const AuthorLink = ({ id, name }: { id: string; name: string }) => (
  <Link to={`/auteur/${id}`} className="flex items-center gap-2 font-medium text-academic-blue hover:underline">
    <MemberAvatar id={id} name={name} className="h-6 w-6 text-[10px]" />
    {name}
  </Link>
);
