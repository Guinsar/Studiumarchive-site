import { colorFor } from '@/lib/colors';

/** Initiales sur une couleur stable : un même membre garde toujours la sienne. */
export const MemberAvatar = ({ id, name, className = 'h-9 w-9 text-sm' }: { id: string; name: string; className?: string }) => {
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
