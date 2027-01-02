import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bonhomme } from '@/components/bonhommes/Bonhomme';
import { Button } from '@/components/ui/button';

/** Le travail déposé vient se poser sur la pile. */
export const DepotReussi = ({ title, message, onClose }: { title: string; message: string; onClose: () => void }) => {
  const cadre = useRef<HTMLElement>(null);
  useEffect(() => cadre.current?.scrollIntoView({ block: 'center' }), []);

  return (
    <section ref={cadre} className="forme-pli mb-6 flex flex-col items-center gap-6 bg-[#ffc93c] p-6 pr-12 text-[#1e2a5e] sm:flex-row sm:p-8 sm:pr-14" style={{ '--pli-couleur': '#1e2a5e' } as React.CSSProperties}>
      <div aria-hidden="true" className="flex w-56 shrink-0 items-end">
        <Bonhomme nom="awa" base="bravo" className="h-28" />
        <div className="min-w-0 flex-1 border-b-8 border-[#1e2a5e]">
          <div className="livre-depose ml-1 mr-3 flex h-10 items-center overflow-hidden rounded-l-md rounded-r-sm bg-[#1e3a8a] px-2">
            <span className="truncate font-display text-xs font-semibold text-white">{title}</span>
          </div>
          <div className="ml-3 mr-0 mt-0.5 h-6 rounded-l-md rounded-r-sm bg-[#065f46]" />
          <div className="ml-0 mr-2 mt-0.5 h-6 rounded-l-md rounded-r-sm bg-[#9f1239]" />
        </div>
      </div>
      <div className="min-w-0">
        <h2 className="break-words text-2xl font-bold">« {title} » est sur la pile</h2>
        <p className="mt-2">{message}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={onClose} className="dark:bg-[#1e2a5e] dark:text-white dark:hover:bg-[#1e3a8a]">Déposer un autre travail</Button>
          <Button asChild variant="ghost" className="dark:text-[#1e2a5e]"><Link to="/dashboard">Voir mes travaux</Link></Button>
        </div>
      </div>
    </section>
  );
};
