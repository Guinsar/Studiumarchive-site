import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CARACTERES, dureeBulle, repliqueDe, type Moment, type Scene } from '@/lib/caracteres';
import { actionSuivante, rejoindre, usePause, type Pose } from '@/lib/bonhommes';
import { ATTITUDES, type Attitude } from '@/lib/poses';
import { Dessin, type Nom } from './dessin';
import './bonhommes.css';

const DUREE = 2600;
/** Nombre de clics rapprochés à partir duquel le personnage proteste. */
const INSISTANCE = 5;
const REFLEXES = { bouton: 1300, clic: 1000, menu: 800 } as const;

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
  /** Il entre pour jouer cette scène et n'écoute rien d'autre. */
  scene?: Scene;
}

/** Un petit lecteur qui s'occupe, suit le curseur des yeux et réagit au site selon son caractère. Purement décoratif. */
export const Bonhomme = ({ nom, className = 'h-28', assis, base = 'repos', actions: actionsVoulues, sens = 1, onApproche, scene }: BonhommeProps) => {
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
    return dureeBulle(replique);
  }, [nom]);

  /** Une vraie réaction : le geste de ce personnage, et sa réplique. */
  const scener = useCallback((moment: Exclude<Moment, 'touche'>) => {
    jouer(caractere.reactions[moment], Math.max(DUREE, dire(moment)));
  }, [caractere, dire, jouer]);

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
    // Et elle ne glisse pas sous l'en-tête.
    const haut = milieu.top - 6 - cadre.offsetHeight;
    cadre.style.setProperty('--descente', `${Math.min(44, Math.max(0, 76 - haut))}px`);
  }, [bulle]);

  /** Tenir une pose jusqu'à nouvel ordre, ou la relâcher avec null. */
  const tenir = useCallback((suivante: Pose | null) => {
    window.clearTimeout(minuteur.current);
    fixe.current = occupe.current = suivante !== null;
    setPose(suivante);
  }, []);

  useEffect(() => {
    if (scene) scener(scene);
    return () => {
      window.clearTimeout(minuteur.current);
      window.clearTimeout(minuteurBulle.current);
    };
  }, [scene, scener]);

  useEffect(() => {
    const element = racine.current;
    if (scene) return;
    if (pause || !element) {
      tenir(null);
      setBulle(null);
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
        element.style.setProperty('--ox', `${x * 3.2 * sensActuel.current}px`);
        element.style.setProperty('--oy', `${y * 2.6}px`);
        element.style.setProperty('--tete', `${x * 5 * sensActuel.current}deg`);
        const pres = distance < 110;
        if (pres === proche.current) return;
        proche.current = pres;
        approche.current?.(pres);
        if (pres && !occupe.current && Date.now() - dernierSalut.current > 6000) {
          dernierSalut.current = Date.now();
          jouer(caractere.reactions.approche);
          if (!aSalue.current) {
            aSalue.current = true;
            dire('approche');
          }
        }
      },
      reagir: (signal) => {
        if (signal === 'cache') tenir(caractere.reactions.cache);
        else if (signal === 'decache') {
          if (fixe.current) tenir(null);
        } else if (signal === 'reveil') {
          if (!fixe.current) return;
          tenir(null);
          if (visible) scener('reveil');
        } else if (fixe.current) return;
        else if (signal === 'sommeil') tenir(caractere.reactions.sommeil);
        else if (signal === 'bouton' || signal === 'clic' || signal === 'menu') {
          // Un réflexe n'interrompt jamais une scène.
          if (!occupe.current) jouer(caractere.reactions[signal], REFLEXES[signal]);
        } else scener(signal);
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
  }, [actions, caractere, dire, jouer, pause, scene, scener, tenir]);

  const toucher = (event: React.MouseEvent) => {
    if (pause) return;
    event.stopPropagation();
    const maintenant = Date.now();
    const suite = maintenant - clics.current.dernier < 1500 ? clics.current.nombre + 1 : 1;
    clics.current = { nombre: suite, dernier: maintenant };
    aSalue.current = true;
    if (suite >= INSISTANCE && !fixe.current) {
      scener('insiste');
      return;
    }
    if (!fixe.current) jouer(actionSuivante(caractere.gestes, derniere.current), 1800);
    dire('touche');
  };

  const actuelle = pose ?? base;
  const attitude: Attitude = ATTITUDES[actuelle];

  return (
    <span
      ref={racine}
      aria-hidden="true"
      data-nom={nom}
      data-pose={actuelle}
      data-mouvement={attitude.mouvement}
      data-assis={assis || undefined}
      className={`bonhomme ${className}`}
    >
      {bulle && (
        <span ref={cadreBulle} key={bulle} className="bonhomme-bulle">
          <span className="bonhomme-prenom">{caractere.prenom}</span>
          {bulle}
        </span>
      )}
      <svg viewBox="0 0 200 292" className="h-full w-auto overflow-visible" style={{ transform: sens === -1 ? 'scaleX(-1)' : undefined }} onClick={toucher}>
        <Dessin nom={nom} attitude={attitude} />
      </svg>
    </span>
  );
};

