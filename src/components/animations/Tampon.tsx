interface TamponProps {
  word?: string;
  /** Date affichée sous le mot. */
  date?: Date;
  className?: string;
  /** « clair » sur une couverture colorée, « encre » sur du papier. */
  ton?: 'clair' | 'encre';
}

/** Le tampon du greffe : il s'abat sur la fiche, puis reste en place. */
export const Tampon = ({ word = 'Publié', date, className = '', ton = 'encre' }: TamponProps) => (
  <span
    aria-hidden="true"
    className={`tampon pointer-events-none absolute z-10 inline-block rounded-md border-4 border-double px-4 py-1 text-center font-display font-bold ${
      ton === 'clair' ? 'border-[#1e2a5e] bg-[#ffc93c] text-[#1e2a5e]' : 'border-[#9f1239] bg-white text-[#9f1239] dark:border-[#fda4af] dark:text-[#fda4af]'
    } ${className}`}
  >
    <span className="block text-3xl leading-tight">{word}</span>
    {date && <span className="block text-sm font-semibold">le {date.toLocaleDateString('fr-FR')}</span>}
  </span>
);
