/** Vie commune des petits personnages : regard, réactions aux boutons, sommeil et pause. */
import { useSyncExternalStore } from 'react';
import { SCENES, type Reflexe, type Scene } from './caracteres';
import type { Pose } from './poses';

export type { Pose };

/** Un état concerne toute la troupe ; une scène ou un réflexe, seulement le personnage le plus en vue. */
export type Etat = 'cache' | 'decache' | 'sommeil' | 'reveil';
export type Signal = Etat | Scene | Exclude<Reflexe, Etat>;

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

/** Surface visible à l'écran, pour savoir qui est le mieux placé. */
const surface = (element: Element) => {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  const largeur = Math.min(right, window.innerWidth) - Math.max(left, 0);
  const hauteur = Math.min(bottom, window.innerHeight) - Math.max(top, 64);
  // À moitié caché, il ne jouerait pas la scène correctement.
  return largeur > 0 && hauteur > (bottom - top) * 0.6 ? largeur * hauteur : 0;
};

/** Appelée quand une scène doit se jouer et que personne n'est à l'écran. */
let coulisse: ((scene: Scene) => void) | null = null;
export const ecouterCoulisse = (appeler: (scene: Scene) => void) => {
  coulisse = appeler;
  return () => { if (coulisse === appeler) coulisse = null; };
};

const ETATS: readonly Signal[] = ['cache', 'decache', 'sommeil', 'reveil'];
const estScene = (signal: Signal): signal is Scene => (SCENES as readonly Signal[]).includes(signal);

export const signaler = (signal: Signal) => {
  if (enPause) return;
  if (ETATS.includes(signal)) {
    troupe.forEach((personnage) => personnage.reagir(signal));
    return;
  }
  let meilleur: Personnage | null = null;
  let record = 0;
  troupe.forEach((personnage) => {
    const aire = surface(personnage.element);
    if (aire > record) [meilleur, record] = [personnage, aire];
  });
  if (meilleur) (meilleur as Personnage).reagir(signal);
  else if (estScene(signal)) coulisse?.(signal);
};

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
const clic = (event: Event) => {
  if (bouton(event)) signaler('clic');
  else if ((event.target as Element | null)?.closest?.('button, a, select, [role="tab"]')) signaler('menu');
};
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
