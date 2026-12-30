const COLORS = ['#1d4ed8', '#be123c', '#047857', '#c2410c', '#6d28d9', '#0f766e'];

/** Initiales sur une couleur stable : un même membre garde toujours la sienne. */
export const MemberAvatar = ({ id, name, className = 'h-9 w-9 text-sm' }: { id: string; name: string; className?: string }) => {
  const sum = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  const words = name.trim().split(/\s+/);
  const initials = (words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '');
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: COLORS[sum % COLORS.length] }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold uppercase text-white ${className}`}
    >
      {initials}
    </span>
  );
};
