/** Types de travaux, dans l'ordre des listes. Mêmes valeurs que la contrainte de la base. */
export const WORK_TYPES = [
  'Dissertation', 'Commentaire', 'Cas pratique', 'Exposé', 'Fiche', 'Mémoire', 'Thèse', 'Autre',
] as const;

const LABELS: Record<string, string> = {
  Commentaire: "Commentaire d'arrêt ou de texte",
  Fiche: 'Fiche de lecture ou de révision',
  Autre: 'Autre travail',
};

export const workTypeLabel = (type: string) => LABELS[type] ?? type;

/** Seuls les mémoires et les thèses se citent comme source. Un travail non classé ne se cite pas. */
export const isCitable = (doc: { work_type?: string | null }) =>
  doc.work_type === 'Mémoire' || doc.work_type === 'Thèse';
