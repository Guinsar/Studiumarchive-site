import { useMemberPhoto } from '@/hooks/useMemberPhoto';
import { colorFor } from '@/lib/colors';

/** Photo du membre, ou à défaut ses initiales sur une couleur stable : un même membre garde toujours la sienne. */
export const MemberAvatar = ({ id, name, className = 'h-9 w-9 text-sm' }: { id: string; name: string; className?: string }) => {
  const photo = useMemberPhoto(id);
  if (photo) return <img src={photo} alt="" className={`inline-block shrink-0 rounded-full object-cover ${className}`} />;

  const words = name.trim().split(/\s+/);
  const initials = (words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '');
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: colorFor(id) }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase text-white ${className}`}
    >
      {initials}
    </span>
  );
};
