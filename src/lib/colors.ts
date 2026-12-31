/** Couleurs des reliures, assez foncées pour un texte blanc. */
export const BINDINGS = ['#1e3a8a', '#9f1239', '#065f46', '#9a3412', '#4c1d95', '#115e59'];

/** Couleur stable : un même membre ou un même travail garde toujours la sienne. */
export const colorFor = (id: string) =>
  BINDINGS[[...id].reduce((total, char) => total + char.charCodeAt(0), 0) % BINDINGS.length];
