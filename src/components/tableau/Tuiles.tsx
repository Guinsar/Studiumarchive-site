import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useCountUp } from '@/hooks/useCountUp';

interface RaccourciProps {
  to: string;
  icon: LucideIcon;
  title: string;
  text: string;
  couleur: string;
  /** Nombre de choses à traiter derrière ce raccourci. */
  badge?: number;
}

export const Raccourci = ({ to, icon: Icon, title, text, couleur, badge = 0 }: RaccourciProps) => (
  <Link
    to={to}
    style={{ '--pli-couleur': couleur, '--pli': '28px' } as React.CSSProperties}
    className="forme-pli group flex min-w-0 flex-col gap-3 bg-white p-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-4 focus-visible:outline-[#ffc93c] sm:p-5"
  >
    <span className="flex h-11 w-11 items-center justify-center rounded-[2px_10px_2px_10px] text-white" style={{ background: couleur }}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
    <span className="min-w-0">
      <span className="block break-words font-semibold text-academic-navy group-hover:underline">
        {title}
        {badge > 0 && (
          <span className="ml-2 inline-block rounded-full bg-[#ffc93c] px-2 text-sm font-semibold text-[#1e2a5e]">{badge}</span>
        )}
      </span>
      <span className="mt-1 block text-sm text-academic-slate">{text}</span>
    </span>
  </Link>
);

interface ChiffreProps {
  label: string;
  value: number;
  icon: LucideIcon;
  couleur: string;
  hint?: string;
  decimals?: number;
}

/** Un chiffre qui défile jusqu'à sa valeur, et de nouveau quand elle change. */
export const Chiffre = ({ label, value, icon: Icon, couleur, hint, decimals = 0 }: ChiffreProps) => {
  const shown = useCountUp(value);
  const format = (number: number) =>
    number.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <div className="forme-fiche min-w-0 border-t-4 bg-white p-4 sm:p-5" style={{ borderTopColor: couleur }}>
      <p className="break-words text-sm text-academic-slate">{label}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="font-display text-3xl font-bold tabular-nums text-academic-navy sm:text-4xl">
          <span aria-hidden="true">{format(shown)}</span>
          <span className="sr-only">{format(value)}</span>
        </p>
        <Icon className="h-6 w-6 shrink-0 dark:brightness-[2.2]" style={{ color: couleur }} aria-hidden="true" />
      </div>
      {hint && <p className="mt-1 text-sm text-academic-slate">{hint}</p>}
    </div>
  );
};

export const SectionTableau = ({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) => (
  <section className="space-y-4">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-2xl text-academic-navy">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);
