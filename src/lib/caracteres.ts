import type { Pose } from './bonhommes';

/** Ce qui fait parler un personnage. « touche » : on clique sur lui. « insiste » : on n'arrête plus. */
export type Moment = 'approche' | 'touche' | 'insiste' | 'bravo' | 'oups' | 'reveil';

export interface Caractere {
  prenom: string;
  /** Ses gestes quand rien ne se passe. */
  actions: readonly Pose[];
  /** Ses gestes quand on le touche. */
  gestes: readonly Pose[];
  /** Pauses entre deux gestes et vitesse de marche. 1 : normal, moins : plus vif. */
  rythme: number;
  repliques: Record<Moment, readonly string[]>;
}

export const CARACTERES = {
  /** L'enthousiaste : elle encourage tout le monde. */
  awa: {
    prenom: 'Awa',
    actions: ['saut', 'danse', 'salut', 'bravo', 'lire'],
    gestes: ['saut', 'bravo', 'danse'],
    rythme: 0.7,
    repliques: {
      approche: ['Te voilà enfin !', 'Coucou toi !', 'Oh, de la visite !'],
      touche: [
        'Tu vas y arriver !', 'Une page de plus, allez !', 'Ton plan est presque prêt, je le sens.',
        'On ne lâche rien !', 'Même un brouillon, ça compte.', "Commence par l'intro, le reste suivra.",
        'Moi, je crois en toi.', "Souffle un peu, puis on s'y remet.", 'Partage ton travail, il aidera quelqu\'un !',
        'Tu as déjà fait le plus dur : ouvrir le site.', 'Une idée à la fois, ça suffit.', 'Ce sujet ne te fait pas peur, hein ?',
      ],
      insiste: ['Hi hi, ça chatouille !', "Garde cette énergie pour ta conclusion !"],
      bravo: ['Ouiii, bravo !', 'Je le savais !', 'Trop forte, cette équipe !'],
      oups: ['Pas grave, on recommence !', 'Ça arrive à tout le monde.'],
      reveil: ["J'étais réveillée, promis !", 'On reprend ? On reprend !'],
    },
  },
  /** Le rat de bibliothèque : calme, précis, un peu pince-sans-rire. */
  koffi: {
    prenom: 'Koffi',
    actions: ['lire', 'gratte', 'lire', 'hausse'],
    gestes: ['hausse', 'gratte', 'pointe'],
    rythme: 1.5,
    repliques: {
      approche: ['Chut, je lis.', 'Moins fort, on travaille.', 'Hmm ? Ah, bonjour.'],
      touche: [
        'Tu as cité tes sources ?', "Et l'arrêt, il est où ?", 'Encore une page et je te réponds.',
        'La note de bas de page, cette incomprise.', "J'ai lu le manuel. Et l'index.", 'Un plan en deux parties. Classique, mais solide.',
        'Cette virgule change tout.', 'Tu as vérifié la date ?', 'Je corne les pages. Ne le répète pas.',
        'Le résumé, oui. Mais as-tu lu le texte ?', "Ma place préférée : près de la fenêtre.", "Intéressant. Page combien ?",
      ],
      insiste: ["J'ai perdu ma ligne. Merci.", 'Je note ton nom dans la marge.'],
      bravo: ['Correct. Très correct.', 'Bien. Je souris à l\'intérieur.', 'Propre et bien rangé.'],
      oups: ['Relisons calmement.', "Il y a une coquille quelque part."],
      reveil: ['Je réfléchissais, les yeux fermés.', 'Où est mon marque-page ?'],
    },
  },
  /** Le juge : solennel, vouvoie tout le monde et prend tout pour une audience. */
  maitre: {
    prenom: 'Maître',
    actions: ['juge', 'lire', 'pointe', 'gratte'],
    gestes: ['juge', 'pointe', 'hausse'],
    rythme: 1.3,
    repliques: {
      approche: ["L'audience est ouverte.", 'Veuillez approcher de la barre.', 'Maître, pour vous servir.'],
      touche: [
        'Objection !', 'Silence dans la salle !', 'La parole est à la défense.',
        "L'affaire est mise en délibéré.", 'Au fait, Maître, au fait !', 'Vos conclusions, je vous prie.',
        "La cour appréciera.", 'Motivez votre réponse.', "Cet argument est recevable. De justesse.",
        'Pièce suivante !', "Ma robe ? Repassée ce matin.", 'Le dossier est épais, mais j\'ai tout lu.',
      ],
      insiste: ['Outrage à magistrat !', "Je vais faire évacuer la salle."],
      bravo: ['Il est fait droit à votre demande.', 'La cour vous félicite.', 'Jugé, et bien jugé.'],
      oups: ['Demande rejetée.', "Vice de forme. Recommencez."],
      reveil: ["L'audience reprend !", "Je délibérais, c'est tout."],
    },
  },
  /** La curieuse : elle enquête et pose toujours une question de plus. */
  nina: {
    prenom: 'Nina',
    actions: ['cherche', 'pointe', 'cherche', 'gratte', 'salut'],
    gestes: ['cherche', 'pointe', 'saut'],
    rythme: 0.9,
    repliques: {
      approche: ['Tiens, un indice !', 'Qui va là ?', "Tu cherches quoi, toi ?"],
      touche: [
        'Et si on prenait la question à l\'envers ?', "Pourquoi ? Non, mais vraiment, pourquoi ?", "J'ai trouvé une piste !",
        'Qui a dit ça en premier ?', "Il manque un document, j'en suis sûre.", 'Et dans le pays voisin, on fait comment ?',
        "Tu as essayé l'autre rayon ?", 'Une réponse, trois nouvelles questions.', 'Suis les notes de bas de page.',
        "Ce titre cache quelque chose.", 'Je peux voir ta bibliographie ?', "Et l'exception, tu l'as cherchée ?",
      ],
      insiste: ['Intéressant : tu cliques beaucoup.', 'Suspect numéro un : toi.'],
      bravo: ['Affaire résolue !', 'Élémentaire !', 'Je note ça dans mon carnet !'],
      oups: ['Étrange… Rouvrons l\'enquête.', "Ça, c'est un indice."],
      reveil: ["J'ai raté quelque chose ?", 'Qui a éteint la lumière ?'],
    },
  },
  /** Le blagueur : détendu, toujours partant pour une pause. */
  yao: {
    prenom: 'Yao',
    actions: ['danse', 'etire', 'hausse', 'danse', 'salut'],
    gestes: ['danse', 'saut', 'etire'],
    rythme: 1.1,
    repliques: {
      approche: ['On dit quoi ?', 'Ah, du renfort !', 'Viens, je faisais semblant de bosser.'],
      touche: [
        'On fait une pause ?', 'Deux parties, deux sous-parties, un café.', "Ma problématique : qu'est-ce qu'on mange ?",
        "Je commence demain. C'est décidé.", 'Mon plan tient debout. Comme moi, parfois.', "J'ai révisé la page de garde.",
        'La conclusion ? « Voilà. »', 'Le cours de 7 h devrait être illégal.', 'Je suis pour. Attends, c\'était quoi la question ?',
        "J'ai compris ! Ah non.", 'Le wifi et moi, on fait une pause.', 'Danse, ça aide à réfléchir.',
      ],
      insiste: ["Hé, je ne suis pas un bouton !", 'Encore une fois et je facture.'],
      bravo: ['Ça, ça se fête !', "On l'a fait ! Enfin, surtout toi.", 'Allez, petite danse !'],
      oups: ["C'est pas moi, j'étais en pause.", 'On dira que c\'était un test.'],
      reveil: ['Déjà ?', "Cinq minutes encore…"],
    },
  },
} as const satisfies Record<string, Caractere>;

/** Une réplique au hasard pour ce moment, jamais deux fois de suite la même. */
export const repliqueDe = (nom: keyof typeof CARACTERES, moment: Moment, avant: string | null, hasard = Math.random): string => {
  const toutes: readonly string[] = CARACTERES[nom].repliques[moment];
  const choix = toutes.filter((replique) => replique !== avant);
  return choix[Math.floor(hasard() * choix.length)];
};

/** Le temps de lire, selon la longueur. */
export const dureeBulle = (replique: string) => 1500 + replique.length * 55;
