import { Bonhomme } from '@/components/bonhommes/Bonhomme';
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

/** Bandeau de titre bleu nuit, avec un marque-page jaune, commun à toutes les pages. */
export const PageBand = ({ title, children, aside, width = 'max-w-5xl' }: PageBandProps) => (
  <div className="bg-[#1e2a5e] text-white">
    <div className={`container relative mx-auto flex items-center gap-5 px-4 py-8 pr-20 sm:py-12 sm:pr-44 ${width}`}>
      {aside}
      <div className="min-w-0">
        <h1 className="break-words text-3xl leading-tight sm:text-4xl">{title}</h1>
        {children && <div className="mt-2 max-w-prose">{children}</div>}
      </div>
      <span className="absolute bottom-0 right-20 hidden sm:block"><Bonhomme nom="yao" className="block h-28" /></span>
      <span aria-hidden="true" className="forme-ruban absolute right-5 top-0 h-20 w-9 bg-[#ffc93c]" />
    </div>
  </div>
);
