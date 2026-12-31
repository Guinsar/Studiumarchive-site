import { Promeneur } from '@/components/bonhommes/Promeneur';
import { changerPause, usePause } from '@/lib/bonhommes';
import { Link } from 'react-router-dom';

export const SiteFooter = () => {
  const pause = usePause();
  return (
  <footer className="bg-[#1e2a5e] text-white">
    <Promeneur />
    <div className="container mx-auto flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-6">
      <p className="font-display font-semibold">StudiumArchive</p>
      <nav aria-label="Informations" className="flex flex-wrap gap-x-6 gap-y-2">
        <Link to="/a-propos" className="hover:underline">À propos</Link>
        <Link to="/regles" className="hover:underline">Règles et confidentialité</Link>
        <button type="button" onClick={() => changerPause(!pause)} className="hover:underline">
          {pause ? 'Relancer les animations' : 'Arrêter les animations'}
        </button>
      </nav>
    </div>
  </footer>
  );
};
