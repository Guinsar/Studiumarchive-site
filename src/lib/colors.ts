/** Couleurs des reliures, assez foncées pour un texte blanc. */
export const BINDINGS = ['#1d4ed8', '#be123c', '#047857', '#c2410c', '#6d28d9', '#0f766e'];

/** Couleur stable : un même membre ou un même travail garde toujours la sienne. */
export const colorFor = (id: string) =>
  BINDINGS[[...id].reduce((total, char) => total + char.charCodeAt(0), 0) % BINDINGS.length];
