/**
 * Phrases tirées au hasard sur le site. Pour en ajouter une, il suffit d'écrire une ligne dans la bonne liste.
 * Pas de fausse citation : seuls les adages sont des formules connues.
 */
export const PHRASES = {
  heroTitle: [
    "Votre mémoire mérite mieux qu'un tiroir",
    'Un bon plan se partage',
    "Quelqu'un a déjà séché sur votre sujet",
    'Vos nuits blanches peuvent servir à un autre',
    "Deux parties, deux sous-parties, et un peu d'aide",
    'Ce devoir noté peut encore rendre service',
    'La page blanche recule quand on est plusieurs',
  ],
  heroText: [
    'Partagez vos travaux de droit, lisez ceux des autres et trouvez de quoi nourrir votre prochain sujet.',
    "Exposés, dissertations, commentaires, mémoires : déposez les vôtres et voyez comment d'autres s'y sont pris.",
    'Un étudiant dépose, un autre comprend enfin son cours. Le prochain, ce sera peut-être vous.',
  ],
  subjects: [
    'Quelle matière vous donne du fil à retordre ?',
    "On révise quoi aujourd'hui ?",
    'Par quelle matière commence-t-on ?',
    'Quel cours vous empêche de dormir ?',
  ],
  emptyPile: [
    "La pile est vide pour l'instant. À vous de poser le premier !",
    "Pas encore de livre sur la table. Le vôtre serait bien ici.",
  ],
  library: [
    "Lisez, comparez, puis écrivez avec vos propres mots.",
    "Un plan qui vous plaît ? Regardez surtout comment il est justifié.",
    "Inspirez-vous de la méthode, ne recopiez pas le paragraphe.",
    "Commencez par les notes de bas de page : les bonnes sources s'y cachent.",
    "Un travail vous a aidé ? Dites merci à son auteur.",
  ],
  libraryEmpty: [
    "Rien sur cette étagère pour l'instant",
    'Cette étagère attend son premier livre',
    'Le rayon est vide, mais pas pour longtemps',
  ],
  submit: [
    "Ce que vous avez mis des semaines à comprendre peut faire gagner des heures à quelqu'un.",
    "Même un devoir moyen peut débloquer un camarade.",
    "Relisez la page de garde, puis lancez-vous.",
    "Un titre précis, et votre travail trouvera ses lecteurs.",
  ],
  submitted: ['Bravo, travail déposé !', 'Et un livre de plus sur la pile !', 'Merci pour les autres !', "C'est déposé, beau geste !"],
  requests: [
    "Décrivez le travail qu'il vous faut. Un autre étudiant l'a peut-être dans son ordinateur.",
    "Demander n'a jamais fait baisser une note. Dites ce que vous cherchez.",
    "Quelqu'un a sûrement traité ce sujet l'an dernier. Posez la question.",
  ],
  conversations: [
    'Une question, un doute sur un arrêt, un sujet à débattre ? Lancez-vous.',
    "Pas d'accord avec le juge ? Expliquez pourquoi.",
    "Il n'y a pas de question bête la veille d'un partiel.",
    'Trois avis valent mieux que deux colonnes de brouillon.',
  ],
  auth: [
    "Entrez, il y a de la place sur l'étagère",
    'Prenez une chaise, on révise ensemble',
    'Votre place en salle de lecture est libre',
  ],
  dashboard: [
    'Vos travaux, vos favoris et vos conversations au même endroit.',
    'Votre coin de bibliothèque, rangé comme il faut.',
    'Voici ce que vous avez déposé, gardé et raconté.',
  ],
  bulles: [
    'Objection !', 'Courage !', 'Deux parties, deux sous-parties.', "Et l'arrêt, il est où ?", 'Chut, je lis.',
    'On fait une pause ?', 'La séance est levée !', 'Tu as cité tes sources ?', 'Encore une page…', 'Bien vu !',
  ],
  notFound: [
    "Cette page n'est pas sur l'étagère",
    'Page introuvable, le recours est rejeté',
    "Ce livre a été emprunté, ou il n'a jamais existé",
  ],
} as const satisfies Record<string, readonly string[]>;

/** Adages juridiques consacrés, avec leur sens en français. */
export const ADAGES = [
  { latin: 'Pacta sunt servanda', sens: 'Les conventions doivent être respectées.' },
  { latin: 'Audi alteram partem', sens: "Entends aussi l'autre partie." },
  { latin: 'Nullum crimen, nulla poena sine lege', sens: 'Pas de crime ni de peine sans loi.' },
  { latin: 'Specialia generalibus derogant', sens: 'Les règles spéciales dérogent aux règles générales.' },
  { latin: 'Actori incumbit probatio', sens: 'La preuve incombe au demandeur.' },
  { latin: 'In dubio pro reo', sens: "Le doute profite à l'accusé." },
  { latin: 'Fraus omnia corrumpit', sens: 'La fraude corrompt tout.' },
  { latin: 'Non bis in idem', sens: 'Nul ne peut être poursuivi ou puni deux fois pour les mêmes faits.' },
  { latin: 'Nemo auditur propriam turpitudinem allegans', sens: 'Nul ne peut se prévaloir de sa propre turpitude.' },
  { latin: 'Res judicata pro veritate habetur', sens: 'La chose jugée est tenue pour vraie.' },
  { latin: 'Dura lex, sed lex', sens: "La loi est dure, mais c'est la loi." },
  { latin: 'Nemo censetur ignorare legem', sens: "Nul n'est censé ignorer la loi." },
  { latin: 'Nemo judex in causa sua', sens: 'Nul ne peut être juge de sa propre cause.' },
  { latin: 'Lex posterior derogat priori', sens: "La loi nouvelle déroge à l'ancienne." },
  { latin: 'Accessorium sequitur principale', sens: "L'accessoire suit le principal." },
  { latin: 'Nemo plus juris ad alium transferre potest quam ipse habet', sens: "Nul ne peut transférer à autrui plus de droits qu'il n'en a lui-même." },
  { latin: 'Ubi lex non distinguit, nec nos distinguere debemus', sens: 'Là où la loi ne distingue pas, nous ne devons pas distinguer.' },
  { latin: 'Infans conceptus pro nato habetur quoties de commodis ejus agitur', sens: "L'enfant conçu est tenu pour né chaque fois qu'il y va de son intérêt." },
  { latin: 'Exceptio est strictissimae interpretationis', sens: "L'exception s'interprète strictement." },
] as const;

/** Tire un indice au hasard, différent du précédent dès qu'il y a au moins deux choix. */
export const pickIndex = (length: number, previous: number | null, random = Math.random) => {
  if (length < 2) return 0;
  if (previous === null || previous < 0 || previous >= length) return Math.floor(random() * length);
  const index = Math.floor(random() * (length - 1));
  return index >= previous ? index + 1 : index;
};
