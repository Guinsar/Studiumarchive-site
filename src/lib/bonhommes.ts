/** Vie commune des petits personnages : regard, réactions aux boutons, sommeil et pause. */
import { useSyncExternalStore } from 'react';

export type Pose =
  | 'repos' | 'salut' | 'saut' | 'lire' | 'dort' | 'cache' | 'hausse' | 'pointe'
  | 'cherche' | 'gratte' | 'danse' | 'etire' | 'bravo' | 'marche' | 'juge';

/** bouton : survol d'une action principale. clic : appui dessus. cache : saisie d'un mot de passe. */
export type Signal = 'bouton' | 'clic' | 'bravo' | 'oups' | 'cache' | 'decache' | 'sommeil' | 'reveil';

export interface Regard { x: number; y: number; distance: number }

/** Direction du regard, limitée à ce que l'œil peut faire. */
export const regardVers = (dx: number, dy: number): Regard => {
  const distance = Math.hypot(dx, dy);
  const force = Math.min(1, distance / 160) / (distance || 1);
  return { x: dx * force, y: dy * force, distance };
};

/** Une action au hasard, différente de la précédente quand c'est possible. */
export const actionSuivante = (actions: readonly Pose[], derniere: Pose | null, hasard = Math.random): Pose => {
  const choix = actions.length > 1 ? actions.filter((action) => action !== derniere) : actions;
  return choix[Math.floor(hasard() * choix.length)] ?? 'salut';
};

// ---- Pause des animations -------------------------------------------------
const CLE = 'animations';
const abonnesPause = new Set<() => void>();
const lirePause = () => {
  try {
    const choix = localStorage.getItem(CLE);
    if (choix) return choix === 'non';
  } catch { /* Stockage indisponible. */ }
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
};
let enPause = typeof window !== 'undefined' && lirePause();
const marquer = () => document.documentElement.classList.toggle('sans-animation', enPause);
if (typeof document !== 'undefined') marquer();

export const changerPause = (pause: boolean) => {
  enPause = pause;
  try { localStorage.setItem(CLE, pause ? 'non' : 'oui'); } catch { /* Le choix vaut pour cette visite. */ }
  marquer();
  abonnesPause.forEach((prevenir) => prevenir());
};

export const usePause = () =>
  useSyncExternalStore((prevenir) => {
    abonnesPause.add(prevenir);
    return () => abonnesPause.delete(prevenir);
  }, () => enPause);

// ---- Écoute partagée : une seule pour tous les personnages ----------------
interface Personnage {
  element: Element;
  regarder: (regard: Regard) => void;
  reagir: (signal: Signal) => void;
}
const troupe = new Set<Personnage>();
const AVANT_SOMMEIL = 40_000;
let pointeur: { x: number; y: number } | null = null;
let image = 0;
let sommeil = 0;
let endormis = false;

let dernierMot = 0;
/** Quand le site réagit, un seul personnage prend la parole. */
export const prendreLaParole = () => {
  if (Date.now() - dernierMot < 1500) return false;
  dernierMot = Date.now();
  return true;
};

export const signaler = (signal: Signal) => troupe.forEach((personnage) => personnage.reagir(signal));

const veiller = () => {
  window.clearTimeout(sommeil);
  if (endormis) {
    endormis = false;
    signaler('reveil');
  }
  sommeil = window.setTimeout(() => {
    endormis = true;
    signaler('sommeil');
  }, AVANT_SOMMEIL);
};

const suivre = (event: PointerEvent) => {
  pointeur = { x: event.clientX, y: event.clientY };
  veiller();
  if (image || enPause) return;
  image = requestAnimationFrame(() => {
    image = 0;
    troupe.forEach(({ element, regarder }) => {
      const cadre = element.getBoundingClientRect();
      if (cadre.bottom < 0 || cadre.top > window.innerHeight) return;
      regarder(regardVers(pointeur!.x - (cadre.left + cadre.width / 2), pointeur!.y - (cadre.top + cadre.height * 0.25)));
    });
  });
};

const bouton = (event: Event) => (event.target as Element | null)?.closest?.('.forme-marque');
const survol = (event: PointerEvent) => {
  const cible = bouton(event);
  if (cible && !cible.contains(event.relatedTarget as Node | null)) signaler('bouton');
};
const clic = (event: Event) => { if (bouton(event)) signaler('clic'); };
const motDePasse = (event: FocusEvent) => (event.target as HTMLInputElement | null)?.type === 'password';
const entree = (event: FocusEvent) => { if (motDePasse(event)) signaler('cache'); };
const sortie = (event: FocusEvent) => { if (motDePasse(event)) signaler('decache'); };

const brancher = (methode: 'addEventListener' | 'removeEventListener') => {
  window[methode]('pointermove', suivre as EventListener, { passive: true });
  window[methode]('pointerdown', suivre as EventListener, { passive: true });
  window[methode]('keydown', veiller);
  window[methode]('scroll', veiller, { passive: true });
  document[methode]('pointerover', survol as EventListener);
  document[methode]('click', clic);
  document[methode]('focusin', entree as EventListener);
  document[methode]('focusout', sortie as EventListener);
};

export const rejoindre = (personnage: Personnage) => {
  if (troupe.size === 0) {
    brancher('addEventListener');
    veiller();
  }
  troupe.add(personnage);
  return () => {
    troupe.delete(personnage);
    if (troupe.size === 0) {
      brancher('removeEventListener');
      window.clearTimeout(sommeil);
      endormis = false;
    }
  };
};
