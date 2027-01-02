import { useCallback, useEffect, useRef, useState } from 'react';
import { CARACTERES } from '@/lib/caracteres';
import { usePause } from '@/lib/bonhommes';
import { Bonhomme } from './Bonhomme';
import { TROUPE, type Nom } from './dessin';

const NOMS = Object.keys(TROUPE) as Nom[];
const VITESSE = 46; // pixels par seconde
const LARGEUR = 66;
const MARGE = 70;

/** Un membre de la troupe se promène en bas de page et s'arrête quand on s'approche. */
export const Promeneur = () => {
  const pause = usePause();
  const piste = useRef<HTMLDivElement>(null);
  const marcheur = useRef<HTMLDivElement>(null);
  const minuteur = useRef(0);
  const [nom] = useState(() => NOMS[Math.floor(Math.random() * NOMS.length)]);
  const [trajet, setTrajet] = useState({ x: MARGE, duree: 0, sens: 1 as 1 | -1, marche: false });

  const position = () => {
    const cadre = marcheur.current?.getBoundingClientRect();
    return cadre && piste.current ? cadre.left - piste.current.getBoundingClientRect().left : MARGE;
  };

  const partir = useCallback((attente: number) => {
    window.clearTimeout(minuteur.current);
    minuteur.current = window.setTimeout(() => {
      const largeur = piste.current?.clientWidth ?? 0;
      const place = Math.max(0, largeur - LARGEUR - 2 * MARGE);
      const depart = position();
      const x = MARGE + Math.random() * place;
      if (document.hidden || Math.abs(x - depart) < 50) return partir(1500);
      const duree = (Math.abs(x - depart) / VITESSE) * CARACTERES[nom].rythme;
      setTrajet({ x, duree, sens: x > depart ? 1 : -1, marche: true });
      minuteur.current = window.setTimeout(() => {
        setTrajet((avant) => ({ ...avant, marche: false }));
        partir(3500 + Math.random() * 4000);
      }, duree * 1000);
    }, attente);
  }, [nom]);

  const arreter = useCallback(() => {
    window.clearTimeout(minuteur.current);
    const x = position();
    setTrajet((avant) => ({ ...avant, x, duree: 0, marche: false }));
  }, []);

  useEffect(() => {
    if (pause) {
      arreter();
      return;
    }
    partir(1200);
    const redimensionner = () => {
      window.clearTimeout(minuteur.current);
      setTrajet({ x: MARGE, duree: 0, sens: 1, marche: false });
      partir(1500);
    };
    window.addEventListener('resize', redimensionner);
    return () => {
      window.clearTimeout(minuteur.current);
      window.removeEventListener('resize', redimensionner);
    };
  }, [arreter, partir, pause]);

  return (
    <div ref={piste} aria-hidden="true" className="relative h-28 bg-page [overflow-x:clip]">
      <div
        ref={marcheur}
        className="absolute bottom-0 left-0"
        style={{ transform: `translateX(${trajet.x}px)`, transition: `transform ${trajet.duree}s linear` }}
      >
        <Bonhomme
          nom={nom}
          className="block h-24"
          sens={trajet.sens}
          base={trajet.marche ? 'marche' : 'repos'}
          onApproche={(proche) => (proche ? arreter() : partir(1200))}
          actions={trajet.marche ? MARCHE : undefined}
        />
      </div>
    </div>
  );
};

const MARCHE = [] as const;
