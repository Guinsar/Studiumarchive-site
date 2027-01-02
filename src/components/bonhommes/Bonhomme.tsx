import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CARACTERES, dureeBulle, repliqueDe, type Moment } from '@/lib/caracteres';
import { actionSuivante, prendreLaParole, rejoindre, usePause, type Pose } from '@/lib/bonhommes';
import './bonhommes.css';

interface Tenue {
  peau: string;
  habit: string;
  jambes: string;
  cheveux: string;
  coiffure: 'court' | 'afro' | 'chignons' | 'foulard';
  detail?: 'pois' | 'rabat' | 'poche';
  lunettes?: boolean;
}

export const TROUPE = {
  awa: { peau: '#8d5524', habit: '#9f1239', jambes: '#1e2a5e', cheveux: '#1c1210', coiffure: 'chignons', detail: 'pois' },
  koffi: { peau: '#6b3f1d', habit: '#065f46', jambes: '#9a3412', cheveux: '#17100e', coiffure: 'court', lunettes: true, detail: 'poche' },
  maitre: { peau: '#7a4a25', habit: '#20202e', jambes: '#20202e', cheveux: '#17100e', coiffure: 'court', detail: 'rabat' },
  nina: { peau: '#a5673f', habit: '#1e3a8a', jambes: '#3b2a20', cheveux: '#c2410c', coiffure: 'foulard', detail: 'pois' },
  yao: { peau: '#75441f', habit: '#ffc93c', jambes: '#8fa9ee', cheveux: '#120c0a', coiffure: 'afro', detail: 'poche' },
} satisfies Record<keyof typeof CARACTERES, Tenue>;

export type Nom = keyof typeof TROUPE;

/** Angle des bras, gauche puis droit, en degrés. 0 : le long du corps. */
const BRAS: Record<Pose, [number, number]> = {
  repos: [10, -10], salut: [12, -150], saut: [150, -150], lire: [-34, 34], dort: [4, -4], cache: [198, -198],
  hausse: [68, -68], pointe: [14, -98], cherche: [40, -112], gratte: [12, -196], danse: [120, -40],
  etire: [172, -172], bravo: [158, -158], marche: [0, 0], juge: [16, -70],
};

/** Nombre de clics rapprochés à partir duquel le personnage proteste. */
const INSISTANCE = 5;
const DUREE = 2400;

interface BonhommeProps {
  nom: Nom;
  className?: string;
  /** Assis au bord de ce qui se trouve dessous, jambes pendantes. */
  assis?: boolean;
  /** Ce qu'il fait quand rien ne se passe. */
  base?: Pose;
  actions?: readonly Pose[];
  /** 1 : tourné vers la droite. -1 : vers la gauche. */
  sens?: 1 | -1;
  /** Prévient quand on s'approche de lui, ou qu'on s'en éloigne. */
  onApproche?: (proche: boolean) => void;
}

/** Un petit lecteur qui s'occupe, suit le curseur des yeux et réagit au site. Purement décoratif. */
export const Bonhomme = ({ nom, className = 'h-28', assis, base = 'repos', actions: actionsVoulues, sens = 1, onApproche }: BonhommeProps) => {
  const tenue: Tenue = TROUPE[nom];
  const caractere = CARACTERES[nom];
  const actions: readonly Pose[] = actionsVoulues ?? caractere.actions;
  const pause = usePause();
  const racine = useRef<HTMLSpanElement>(null);
  const [pose, setPose] = useState<Pose | null>(null);
  const [bulle, setBulle] = useState<string | null>(null);
  const minuteur = useRef(0);
  const minuteurBulle = useRef(0);
  const cadreBulle = useRef<HTMLSpanElement>(null);
  const derniereReplique = useRef<string | null>(null);
  const aSalue = useRef(false);
  const clics = useRef({ nombre: 0, dernier: 0 });
  const occupe = useRef(false);
  const fixe = useRef(false);
  const derniere = useRef<Pose | null>(null);
  const proche = useRef(false);
  const dernierSalut = useRef(0);
  const sensActuel = useRef(sens);
  const approche = useRef(onApproche);
  sensActuel.current = sens;
  approche.current = onApproche;

  const jouer = useCallback((suivante: Pose, duree = DUREE) => {
    window.clearTimeout(minuteur.current);
    occupe.current = true;
    derniere.current = suivante;
    setPose(suivante);
    minuteur.current = window.setTimeout(() => {
      occupe.current = false;
      setPose(null);
    }, duree);
  }, []);

  const dire = useCallback((moment: Moment) => {
    const replique = repliqueDe(nom, moment, derniereReplique.current);
    derniereReplique.current = replique;
    setBulle(replique);
    window.clearTimeout(minuteurBulle.current);
    minuteurBulle.current = window.setTimeout(() => setBulle(null), dureeBulle(replique));
  }, [nom]);

  // La bulle reste dans l'écran, même quand le personnage est au bord.
  useLayoutEffect(() => {
    const cadre = cadreBulle.current;
    if (!cadre) return;
    cadre.style.setProperty('--decalage', '0px');
    const milieu = racine.current!.getBoundingClientRect();
    const centre = milieu.left + milieu.width / 2;
    const moitie = cadre.offsetWidth / 2 + 8;
    const largeur = document.documentElement.clientWidth;
    const decalage = Math.max(0, moitie - centre) - Math.max(0, centre + moitie - largeur);
    cadre.style.setProperty('--decalage', `${decalage}px`);
  }, [bulle]);

  /** Tenir une pose jusqu'à nouvel ordre, ou la relâcher avec null. */
  const tenir = useCallback((suivante: Pose | null) => {
    window.clearTimeout(minuteur.current);
    fixe.current = occupe.current = suivante !== null;
    setPose(suivante);
  }, []);

  useEffect(() => {
    const element = racine.current;
    if (pause || !element) {
      tenir(null);
      return;
    }

    let visible = false;
    let prochaine = 0;
    const observateur = new IntersectionObserver(([entree]) => {
      visible = entree.isIntersecting;
      element.dataset.visible = String(visible);
    });
    observateur.observe(element);

    const programmer = () => {
      prochaine = window.setTimeout(() => {
        if (visible && actions.length && !occupe.current && !document.hidden) jouer(actionSuivante(actions, derniere.current));
        programmer();
      }, (3500 + Math.random() * 5000) * caractere.rythme);
    };
    programmer();

    const quitter = rejoindre({
      element,
      regarder: ({ x, y, distance }) => {
        element.style.setProperty('--ox', `${x * 2.4 * sensActuel.current}px`);
        element.style.setProperty('--oy', `${y * 1.8}px`);
        element.style.setProperty('--tete', `${x * 7 * sensActuel.current}deg`);
        const pres = distance < 110;
        if (pres !== proche.current) {
          proche.current = pres;
          approche.current?.(pres);
          if (pres && !occupe.current && Date.now() - dernierSalut.current > 6000) {
            dernierSalut.current = Date.now();
            jouer('salut');
            if (!aSalue.current) {
              aSalue.current = true;
              dire('approche');
            }
          }
        }
      },
      reagir: (signal) => {
        if (signal === 'cache') tenir('cache');
        else if (signal === 'decache') tenir(null);
        else if (fixe.current && signal !== 'reveil') return;
        else if (signal === 'sommeil') tenir('dort');
        else if (signal === 'reveil') {
          if (!fixe.current) return;
          tenir(null);
          jouer('etire', 1600);
          if (visible && prendreLaParole()) dire('reveil');
        } else if (signal === 'bouton') {
          if (!occupe.current) jouer(actionSuivante(['pointe', 'danse', 'salut'], derniere.current), 1500);
        } else if (signal === 'clic') jouer('saut', 1000);
        else {
          if (signal === 'bravo') jouer('bravo', 3200);
          else jouer('hausse', 2600);
          if (visible && prendreLaParole()) dire(signal === 'bravo' ? 'bravo' : 'oups');
        }
      },
    });

    return () => {
      observateur.disconnect();
      window.clearTimeout(prochaine);
      window.clearTimeout(minuteur.current);
      window.clearTimeout(minuteurBulle.current);
      occupe.current = fixe.current = false;
      quitter();
    };
  }, [actions, caractere, dire, jouer, pause, tenir]);

  const toucher = () => {
    if (pause) return;
    if (!fixe.current) jouer(actionSuivante(caractere.gestes, derniere.current), 1400);
    const maintenant = Date.now();
    const suite = maintenant - clics.current.dernier < 1500 ? clics.current.nombre + 1 : 1;
    clics.current = { nombre: suite, dernier: maintenant };
    aSalue.current = true;
    dire(suite >= INSISTANCE ? 'insiste' : 'touche');
  };

  const actuelle = pose ?? base;
  const [gauche, droite] = BRAS[actuelle];
  const membre = { stroke: tenue.habit, strokeWidth: 8, strokeLinecap: 'round' } as const;

  return (
    <span ref={racine} aria-hidden="true" data-pose={actuelle} data-assis={assis || undefined} className={`bonhomme ${className}`}>
      {bulle && (
        <span ref={cadreBulle} key={bulle} className="bonhomme-bulle">
          <span className="bonhomme-prenom">{caractere.prenom}</span>
          {bulle}
        </span>
      )}
      <svg viewBox="0 0 80 119" className="h-full w-auto overflow-visible" style={{ transform: sens === -1 ? 'scaleX(-1)' : undefined }} onClick={toucher}>
        <g className="bh-tout">
          <g className="bh-jambes" stroke={tenue.jambes} strokeWidth="8" strokeLinecap="round" fill={tenue.jambes}>
            <g className="bh-jambe-g"><path d="M33 88v24" /><path d="M32 115h-5" strokeWidth="7" /></g>
            <g className="bh-jambe-d"><path d="M47 88v24" /><path d="M48 115h5" strokeWidth="7" /></g>
          </g>
          <g className="bh-corps">
            <path d="M30 47h20c6 0 8 4 9 9l3 31c0 4-2 6-5 6H23c-3 0-5-2-5-6l3-31c1-5 3-9 9-9Z" fill={tenue.habit} />
            {tenue.detail === 'pois' && (
              <g fill="#ffc93c"><circle cx="30" cy="66" r="2.6" /><circle cx="42" cy="60" r="2.6" /><circle cx="51" cy="70" r="2.6" /><circle cx="37" cy="78" r="2.6" /><circle cx="26" cy="84" r="2.6" /><circle cx="50" cy="85" r="2.6" /></g>
            )}
            {tenue.detail === 'rabat' && <path d="M36 46h8l3 20-7 4-7-4Z" fill="#fff" />}
            {tenue.detail === 'poche' && <path d="M43 60h9v9h-9Z" fill="#fff" opacity=".85" />}
            <g className="bh-tete">
              {tenue.coiffure === 'afro' && <circle cx="40" cy="23" r="22" fill={tenue.cheveux} />}
              {tenue.coiffure === 'chignons' && <g fill={tenue.cheveux}><circle cx="24" cy="12" r="8" /><circle cx="56" cy="12" r="8" /><circle cx="40" cy="25" r="18.5" /></g>}
              <circle cx="40" cy="29" r="17" fill={tenue.peau} />
              {tenue.coiffure === 'court' && <path d="M23 27c-1-12 7-18 17-18s18 6 17 18c-4-7-10-9-17-9s-13 2-17 9Z" fill={tenue.cheveux} />}
              {tenue.coiffure === 'chignons' && <path d="M23 26c0-11 8-15 17-15s17 4 17 15c-6-6-11-7-17-7s-11 1-17 7Z" fill={tenue.cheveux} />}
              {tenue.coiffure === 'foulard' && <g fill={tenue.cheveux}><path d="M22 26C21 11 30 7 40 7s19 4 18 19c-6-5-12-6-18-6s-12 1-18 6Z" /><path d="M46 9c2-9 12-9 13-3 6 1 5 9-3 9Z" /></g>}
              <g className="bh-yeux">
                <g className="bh-ouverts" fill="#fff"><circle cx="33.5" cy="29" r="4.2" /><circle cx="46.5" cy="29" r="4.2" /><g className="bh-pupilles" fill="#111"><circle cx="33.5" cy="29" r="2.1" /><circle cx="46.5" cy="29" r="2.1" /></g></g>
                <path className="bh-fermes" d="M29.5 29.500q4 3.5 8 0M42.5 29.500q4 3.5 8 0" fill="none" stroke="#111" strokeWidth="1.8" strokeLinecap="round" />
              </g>
              {tenue.lunettes && <path d="M28 29a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M41 29a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M39 28.500h2" fill="none" stroke="#111" strokeWidth="1.6" />}
              <path className="bh-sourire" d="M34.5 38q5.5 4.5 11 0" fill="none" stroke="#111" strokeWidth="1.9" strokeLinecap="round" />
              <circle className="bh-bouche" cx="40" cy="39.5" r="3" fill="#4a1010" />
            </g>
          </g>
          <g className="bh-livre">
            <path d="M40 68 20 63v18l20 5 20-5V63Z" fill="#ffc93c" stroke="#1e2a5e" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M40 68v18" stroke="#1e2a5e" strokeWidth="2.5" />
          </g>
          <g className="bh-bras-g" style={{ transform: `rotate(${gauche}deg)` }}>
            <path d="M25 55v19" {...membre} /><circle cx="25" cy="80" r="5" fill={tenue.peau} />
          </g>
          <g className="bh-bras-d" style={{ transform: `rotate(${droite}deg)` }}>
            <path d="M55 55v19" {...membre} /><circle cx="55" cy="80" r="5" fill={tenue.peau} />
            <g className="bh-maillet"><path d="M55 80v17" stroke="#7c4a12" strokeWidth="4" strokeLinecap="round" /><path d="M44 96h22v11H44Z" fill="#a8641c" stroke="#5a3410" strokeWidth="2" /></g>
            <g className="bh-loupe"><path d="M55 80v11" stroke="#7c4a12" strokeWidth="4" strokeLinecap="round" /><circle cx="55" cy="99" r="8.5" fill="#dbeafe" fillOpacity=".7" stroke="#1e2a5e" strokeWidth="3" /></g>
          </g>
          <g className="bh-zzz" fill="none" stroke="#1e2a5e" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
            <path d="M60 12h7l-7 8h7" /><path d="M70-2h6l-6 7h6" />
          </g>
        </g>
      </svg>
    </span>
  );
};
