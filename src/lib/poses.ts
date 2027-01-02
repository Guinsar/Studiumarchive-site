/** Toutes les attitudes des personnages. Une main est un point du dessin (200 × 292) ; le bras suit. */
export type Point = readonly [number, number];
export type Visage =
  | 'neutre' | 'joie' | 'rire' | 'etoile' | 'surpris' | 'fache' | 'severe' | 'doute' | 'paisible' | 'las' | 'clin' | 'gene' | 'triste' | 'ailleurs' | 'baille';
export type Mouvement =
  | 'saut' | 'danse' | 'hoche' | 'secoue' | 'incline' | 'coucou' | 'applaudit' | 'frappe' | 'marche' | 'tremble' | 'balance' | 'etire' | 'claque' | 'gratte' | 'ecrit' | 'penche';
/** Tenu dans la main droite de l'image. */
export type Objet = 'marteau' | 'loupe' | 'lampe' | 'pancarte' | 'crayon' | 'pouce';
/** Tenu à deux mains, devant le corps. */
export type Central = 'livre' | 'code' | 'carnet' | 'pile';
/** Ce qui couvre la tête. */
export type Masque = 'livre' | 'dos' | 'foulard' | 'maillot' | 'bonnet' | 'soleil';
export type Effet = 'coeurs' | 'sueur' | 'colere' | 'etoiles' | 'zzz' | 'notes' | 'idee' | 'points' | 'joues';

export interface Attitude {
  g?: Point;
  d?: Point;
  visage?: Visage;
  mouvement?: Mouvement;
  objet?: Objet;
  central?: Central;
  masque?: Masque;
  effet?: Effet;
}

const LIVRE = { g: [70, 202], d: [130, 202] } as const;

export const ATTITUDES = {
  repos: {},
  marche: { mouvement: 'marche' },
  salut: { d: [172, 112], visage: 'joie', mouvement: 'coucou' },
  adieu: { d: [172, 112], visage: 'triste', mouvement: 'coucou' },
  saut: { g: [30, 116], d: [170, 116], visage: 'joie', mouvement: 'saut' },
  bravo: { g: [30, 112], d: [170, 112], visage: 'etoile', mouvement: 'saut', effet: 'etoiles' },
  tada: { g: [24, 164], d: [176, 164], visage: 'joie' },
  applaudit: { g: [93, 184], d: [107, 184], visage: 'rire', mouvement: 'applaudit' },
  encourage: { g: [62, 128], d: [138, 128], visage: 'gene', effet: 'sueur', mouvement: 'hoche' },
  croise: { g: [95, 168], d: [105, 168], visage: 'paisible', mouvement: 'tremble' },
  coeurs: { g: [88, 178], d: [112, 178], visage: 'rire', effet: 'coeurs', mouvement: 'balance' },
  rougit: { g: [58, 120], d: [142, 120], visage: 'paisible', effet: 'joues', mouvement: 'balance' },
  sourit: { d: [106, 130], visage: 'paisible', effet: 'joues' },
  serre: { g: [82, 200], d: [118, 200], central: 'livre', visage: 'rire', mouvement: 'balance' },
  lire: { ...LIVRE, central: 'livre', visage: 'las' },
  leve: { ...LIVRE, central: 'livre', visage: 'doute' },
  feuillette: { ...LIVRE, central: 'livre', visage: 'surpris', mouvement: 'tremble' },
  code: { ...LIVRE, central: 'code', visage: 'severe', mouvement: 'hoche' },
  pile: { g: [68, 214], d: [132, 214], central: 'pile', visage: 'paisible' },
  carnet: { g: [78, 204], d: [112, 190], central: 'carnet', objet: 'crayon', visage: 'doute', mouvement: 'ecrit' },
  coche: { g: [78, 204], d: [112, 190], central: 'carnet', objet: 'crayon', visage: 'joie', mouvement: 'ecrit', effet: 'etoiles' },
  lunettes: { d: [126, 106], visage: 'severe' },
  soupir: { visage: 'las', mouvement: 'incline', effet: 'points' },
  hausse: { g: [36, 166], d: [164, 166], visage: 'doute', mouvement: 'penche' },
  gratte: { d: [158, 82], visage: 'doute', mouvement: 'gratte' },
  pense: { g: [112, 188], d: [112, 148], visage: 'doute', effet: 'points' },
  idee: { d: [164, 108], visage: 'etoile', effet: 'idee', mouvement: 'saut' },
  cherche: { g: [72, 198], d: [162, 130], objet: 'loupe', visage: 'doute', mouvement: 'balance' },
  indice: { g: [72, 198], d: [156, 168], objet: 'loupe', visage: 'surpris', mouvement: 'penche' },
  visiere: { g: [72, 198], d: [146, 78], visage: 'doute', mouvement: 'balance' },
  pointe: { g: [72, 198], d: [182, 150], visage: 'joie', mouvement: 'penche' },
  juge: { g: [72, 204], d: [170, 132], objet: 'marteau', visage: 'severe', mouvement: 'frappe' },
  colere: { g: [72, 198], d: [170, 132], objet: 'marteau', visage: 'fache', mouvement: 'frappe', effet: 'colere' },
  hoche: { g: [88, 190], d: [112, 190], visage: 'paisible', mouvement: 'hoche' },
  refuse: { g: [112, 184], d: [88, 184], visage: 'severe', mouvement: 'secoue' },
  boude: { g: [112, 184], d: [88, 184], visage: 'fache', effet: 'colere', mouvement: 'tremble' },
  soupconne: { g: [112, 184], d: [88, 184], visage: 'doute' },
  incline: { g: [92, 188], d: [60, 200], visage: 'paisible', mouvement: 'incline' },
  danse: { g: [30, 130], d: [164, 190], visage: 'rire', mouvement: 'danse', effet: 'notes' },
  claque: { g: [72, 198], d: [160, 130], visage: 'clin', mouvement: 'claque', effet: 'notes' },
  pouce: { g: [72, 198], d: [158, 150], objet: 'pouce', visage: 'clin' },
  siffle: { g: [86, 204], d: [114, 204], visage: 'ailleurs', effet: 'notes', mouvement: 'balance' },
  pancarte: { g: [72, 198], d: [158, 138], objet: 'pancarte', visage: 'joie', mouvement: 'balance' },
  coeurMain: { d: [94, 178], visage: 'paisible', mouvement: 'incline' },
  etire: { g: [50, 74], d: [150, 74], visage: 'baille', mouvement: 'etire' },
  baille: { d: [106, 130], visage: 'baille', mouvement: 'etire' },
  lampe: { d: [156, 176], objet: 'lampe', visage: 'surpris' },
  dort: { visage: 'paisible', effet: 'zzz', mouvement: 'hoche' },
  bonnet: { masque: 'bonnet', visage: 'paisible', effet: 'zzz' },
  soleil: { g: [72, 198], d: [158, 150], objet: 'pouce', masque: 'soleil', visage: 'joie' },
  cacheMains: { g: [76, 97], d: [124, 97], visage: 'joie' },
  cacheLivre: { g: [56, 110], d: [144, 110], masque: 'livre', visage: 'neutre' },
  cacheDos: { masque: 'dos', g: [86, 200], d: [114, 200] },
  cacheFoulard: { g: [60, 92], d: [140, 92], masque: 'foulard', visage: 'joie' },
  cacheMaillot: { g: [56, 122], d: [144, 122], masque: 'maillot', visage: 'surpris' },
} as const satisfies Record<string, Attitude>;

export type Pose = keyof typeof ATTITUDES;

const EPAULE: Point = [74, 160];
const SEGMENT = 26;

/**
 * Angles de l'épaule et du coude, en degrés vers l'extérieur, pour que la main gauche arrive en (x, y).
 * Le bras s'allonge un peu quand le point est trop loin : c'est un dessin animé.
 */
export const plierBras = ([x, y]: Point) => {
  const dx = x - EPAULE[0];
  const dy = y - EPAULE[1];
  const distance = Math.max(8, Math.hypot(dx, dy));
  const allonge = Math.max(1, distance / (2 * SEGMENT * 0.97));
  const ouverture = (Math.acos(Math.min(1, distance / (2 * SEGMENT * allonge))) * 180) / Math.PI;
  const direction = (Math.atan2(-dx, dy) * 180) / Math.PI;
  // Coude vers l'extérieur, que la main soit en bas ou en l'air.
  const cote = Math.abs(direction) > 95 ? -1 : 1;
  const vers = direction < -95 ? direction + 360 : direction;
  return { epaule: vers + cote * ouverture, coude: -2 * cote * ouverture, allonge };
};

/** Le même calcul pour l'autre bras, en miroir. */
export const miroir = ([x, y]: Point): Point => [200 - x, y];
