import { useEffect, useRef, useState } from 'react';
import { ecouterCoulisse, usePause } from '@/lib/bonhommes';
import type { Scene } from '@/lib/caracteres';
import { Bonhomme } from './Bonhomme';
import { TROUPE, type Nom } from './dessin';

const NOMS = Object.keys(TROUPE) as Nom[];
const DUREE = 4600;

/** Quand personne n'est à l'écran, un personnage sort du coin de la page, réagit, puis repart. */
export const Coulisse = () => {
  const pause = usePause();
  const [entree, setEntree] = useState<{ nom: Nom; scene: Scene; cle: number } | null>(null);
  const dernier = useRef<Nom | null>(null);

  useEffect(() => {
    if (pause) {
      setEntree(null);
      return;
    }
    let minuteur = 0;
    const quitter = ecouterCoulisse((scene) => {
      const choix = NOMS.filter((nom) => nom !== dernier.current);
      const nom = choix[Math.floor(Math.random() * choix.length)];
      dernier.current = nom;
      setEntree({ nom, scene, cle: Date.now() });
      window.clearTimeout(minuteur);
      minuteur = window.setTimeout(() => setEntree(null), DUREE);
    });
    return () => {
      window.clearTimeout(minuteur);
      quitter();
    };
  }, [pause]);

  if (!entree) return null;
  return (
    <div key={entree.cle} aria-hidden="true" className="coulisse pointer-events-none fixed bottom-0 left-4 z-40 sm:left-8">
      <Bonhomme nom={entree.nom} scene={entree.scene} className="block h-28 sm:h-36" />
    </div>
  );
};
