/** Même liste que la contrainte de la base. */
export const EXAM_SESSIONS = ['Travaux dirigés', 'Contrôle continu', 'Première session', 'Deuxième session', 'Autre'] as const;

/** Suggestions pour écrire une matière toujours de la même façon. On peut en saisir une autre. */
export const LAW_COURSES = [
  'Contentieux administratif', 'Droit administratif', 'Droit bancaire', 'Droit civil', 'Droit commercial',
  'Droit communautaire', 'Droit constitutionnel', 'Droit de la famille', 'Droit de la fonction publique',
  'Droit des affaires OHADA', 'Droit des biens', 'Droit des collectivités territoriales', 'Droit des obligations',
  'Droit des sociétés', 'Droit du travail', 'Droit fiscal', 'Droit foncier', 'Droit international privé',
  'Droit international public', 'Droit pénal', 'Droit public économique', "Droits de l'homme et libertés publiques",
  'Finances publiques', 'Histoire du droit', 'Introduction au droit', 'Marchés publics',
  'Méthodologie de la recherche', 'Procédure civile', 'Procédure pénale', 'Relations internationales',
  'Science politique', 'Théorie générale du droit',
];

export interface SubjectValue {
  course: string;
  assignment: string;
  examSession: string;
}

export const EMPTY_SUBJECT: SubjectValue = { course: '', assignment: '', examSession: '' };

/** Ces travaux répondent à un énoncé : sans lui, la copie ne se comprend pas. */
export const answersSubject = (workType: string) => ['Dissertation', 'Commentaire', 'Cas pratique'].includes(workType);

/** Un mémoire ou une thèse a une matière, mais ni énoncé ni session. */
export const hasSubject = (workType: string) => !['Mémoire', 'Thèse'].includes(workType);

/** Pour comparer ou chercher sans tenir compte des accents, des majuscules ni des apostrophes. */
export const simplify = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

export const cleanCourse = (text: string) => {
  const course = text.replace(/\s+/g, ' ').trim();
  return LAW_COURSES.find((known) => simplify(known) === simplify(course)) ?? course.charAt(0).toUpperCase() + course.slice(1);
};

/** Colonnes à enregistrer pour ce sujet. */
export const subjectColumns = (subject: SubjectValue, workType: string) => ({
  course: cleanCourse(subject.course) || null,
  assignment: (hasSubject(workType) && subject.assignment.trim()) || null,
  exam_session: (hasSubject(workType) && subject.examSession) || null,
});
