export const MotifStrip = ({ className = 'h-6 bg-[length:48px_24px]' }: { className?: string }) => (
  <div aria-hidden="true" className={`bg-[url('/motif.svg')] ${className}`} />
);

interface PageBandProps {
  title: React.ReactNode;
  children?: React.ReactNode;
  /** Élément placé à gauche du titre, comme un avatar. */
  aside?: React.ReactNode;
  /** Même largeur que le contenu de la page. */
  width?: string;
}

/** Bandeau de titre jaune, commun à toutes les pages. */
export const PageBand = ({ title, children, aside, width = 'max-w-5xl' }: PageBandProps) => (
  <div className="bg-[#ffc93c] text-[#1e2a5e]">
    <div className={`container mx-auto flex items-center gap-5 px-4 py-8 sm:py-10 ${width}`}>
      {aside}
      <div className="min-w-0">
        <h1 className="break-words text-3xl leading-tight sm:text-4xl">{title}</h1>
        {children && <div className="mt-2 max-w-prose">{children}</div>}
      </div>
    </div>
    <MotifStrip />
  </div>
);
