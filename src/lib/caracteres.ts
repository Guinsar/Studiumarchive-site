import type { Pose } from './poses';

/** Les actions du site auxquelles un personnage répond par une vraie scène. */
export const SCENES = [
  'bravo', 'oups', 'depot', 'recherche', 'coeur', 'vote', 'note', 'commentaire', 'telechargement', 'partage',
  'suppression', 'connexion', 'deconnexion', 'sombre', 'clair',
] as const;
export type Scene = (typeof SCENES)[number];

/** Ce qui le fait parler. « touche » : on clique sur lui. « insiste » : on n'arrête plus. */
export type Moment = 'approche' | 'touche' | 'insiste' | 'reveil' | Scene;

/** Attitudes muettes : survol et clic d'un bouton principal, petit bouton, mot de passe, sommeil. */
export type Reflexe = 'bouton' | 'clic' | 'menu' | 'cache' | 'sommeil';

export interface Caractere {
  prenom: string;
  /** Ses gestes quand rien ne se passe. */
  actions: readonly Pose[];
  /** Ses gestes quand on le touche. */
  gestes: readonly Pose[];
  /** Pauses entre deux gestes et vitesse de marche. 1 : normal, moins : plus vif. */
  rythme: number;
  reactions: Record<Exclude<Moment, 'touche'> | Reflexe, Pose>;
  repliques: Record<Moment, readonly string[]>;
}

export const CARACTERES = {
  /** L'enthousiaste : elle encourage tout le monde. */
  awa: {
    prenom: 'Awa',
    actions: ['saut', 'danse', 'salut', 'applaudit', 'tada'],
    gestes: ['saut', 'applaudit', 'danse', 'coeurs'],
    rythme: 0.7,
    reactions: {
      approche: 'salut', insiste: 'applaudit', reveil: 'etire', bravo: 'applaudit', oups: 'encourage', depot: 'bravo', recherche: 'croise', coeur: 'coeurs', vote: 'applaudit', note: 'tada', commentaire: 'pointe', telechargement: 'serre', partage: 'salut', suppression: 'adieu', connexion: 'saut', deconnexion: 'adieu', sombre: 'baille', clair: 'etire', bouton: 'tada', clic: 'saut', menu: 'hoche', cache: 'cacheMains', sommeil: 'dort',
    },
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
      depot: ["Sur la pile ! Regarde-le, il est beau !", "Ton travail va aider quelqu'un !"],
      recherche: ["Je croise les doigts !", "Allez, trouve, trouve, trouve !"],
      coeur: ["Oh, c'est trop gentil !", "Plein d'amour pour ce travail !"],
      vote: ["Ta voix compte !", "Merci d'avoir participé !"],
      note: ["Une étoile de plus dans le ciel !", "Merci pour l'auteur !"],
      commentaire: ["Bien dit !", "J'adore quand ça discute !"],
      telechargement: ["Prends-en bien soin !", "Bonne lecture !"],
      partage: ["Fais passer le mot !", "Plus on est, mieux on révise !"],
      suppression: ["Au revoir, petit document…", "Il nous manquera un peu."],
      connexion: ["Tu es revenu ! Trop bien !", "On t'attendait !"],
      deconnexion: ["À très vite !", "Reviens nous voir, hein ?"],
      sombre: ["Je bâille, mais je reste avec toi.", "Ambiance veilleuse !"],
      clair: ["Bonjour soleil !", "Nouvelle journée, nouvelle page !"],
    },
  },
  /** Le rat de bibliothèque : calme, précis, un peu pince-sans-rire. */
  koffi: {
    prenom: 'Koffi',
    actions: ['lire', 'lunettes', 'feuillette', 'gratte', 'lire'],
    gestes: ['leve', 'lunettes', 'hausse', 'gratte'],
    rythme: 1.5,
    reactions: {
      approche: 'leve', insiste: 'soupir', reveil: 'lunettes', bravo: 'pouce', oups: 'lunettes', depot: 'pile', recherche: 'feuillette', coeur: 'sourit', vote: 'carnet', note: 'hoche', commentaire: 'gratte', telechargement: 'serre', partage: 'tada', suppression: 'soupir', connexion: 'leve', deconnexion: 'salut', sombre: 'lampe', clair: 'visiere', bouton: 'leve', clic: 'lunettes', menu: 'hausse', cache: 'cacheLivre', sommeil: 'dort',
    },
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
      depot: ["Classé, cote et étagère.", "Ma pile grandit. Parfait."],
      recherche: ["Page 12… non, page 48…", "Un instant, je feuillette."],
      coeur: ["Je ne souris pas. C'est la lumière.", "Noté. Avec plaisir, même."],
      vote: ["Je consigne ton vote. Sans le lire.", "C'est écrit, donc c'est fait."],
      note: ["Évaluation enregistrée.", "Une note juste, c'est un art."],
      commentaire: ["Remarque pertinente. Et la source ?", "Je l'ajoute en note de bas de page."],
      telechargement: ["Ne corne pas les pages.", "Lis-le jusqu'au bout, celui-là."],
      partage: ["Un bon texte doit circuler.", "À rendre en bon état."],
      suppression: ["Une fiche de moins. Soupir.", "L'étagère a un trou."],
      connexion: ["Ta place est gardée.", "Ah. Installe-toi, sans bruit."],
      deconnexion: ["N'oublie pas ton marque-page.", "Éteins en sortant."],
      sombre: ["J'ai ma lampe de lecture.", "La nuit, on lit mieux."],
      clair: ["Mes yeux… Doucement.", "Trop de lumière sur la page."],
    },
  },
  /** Le juge : solennel, vouvoie tout le monde et prend tout pour une audience. */
  maitre: {
    prenom: 'Maître',
    actions: ['juge', 'code', 'hoche', 'refuse', 'incline'],
    gestes: ['juge', 'refuse', 'pointe', 'code'],
    rythme: 1.3,
    reactions: {
      approche: 'incline', insiste: 'colere', reveil: 'juge', bravo: 'juge', oups: 'refuse', depot: 'juge', recherche: 'code', coeur: 'incline', vote: 'juge', note: 'pancarte', commentaire: 'pointe', telechargement: 'code', partage: 'incline', suppression: 'juge', connexion: 'incline', deconnexion: 'incline', sombre: 'bonnet', clair: 'etire', bouton: 'hoche', clic: 'juge', menu: 'hoche', cache: 'cacheDos', sommeil: 'bonnet',
    },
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
      depot: ["Pièce versée au dossier !", "Le greffe en prend acte."],
      recherche: ["Voyons ce que dit le code…", "La cour examine les pièces."],
      coeur: ["La cour est touchée.", "Mes hommages."],
      vote: ["Silence ! On vote.", "Votre voix est inscrite au procès-verbal."],
      note: ["La notation est souveraine.", "Décision motivée, j'espère ?"],
      commentaire: ["Vous avez la parole.", "Observation jointe au dossier."],
      telechargement: ["Copie certifiée conforme.", "Usage strictement studieux, je vous prie."],
      partage: ["Communication des pièces !", "La publicité des débats, un beau principe."],
      suppression: ["Affaire classée.", "Radié du rôle."],
      connexion: ["Veuillez prendre place.", "La cour vous souhaite la bienvenue."],
      deconnexion: ["L'audience est suspendue.", "Vous pouvez disposer."],
      sombre: ["Audience de nuit. Mon bonnet !", "La séance est levée jusqu'à l'aube."],
      clair: ["Le jour se lève, la cour aussi.", "Qu'on ouvre les rideaux du tribunal !"],
    },
  },
  /** La curieuse : elle enquête et pose toujours une question de plus. */
  nina: {
    prenom: 'Nina',
    actions: ['cherche', 'carnet', 'pense', 'indice', 'visiere'],
    gestes: ['indice', 'pointe', 'carnet', 'idee'],
    rythme: 0.9,
    reactions: {
      approche: 'indice', insiste: 'soupconne', reveil: 'visiere', bravo: 'idee', oups: 'cherche', depot: 'coche', recherche: 'cherche', coeur: 'rougit', vote: 'soupconne', note: 'carnet', commentaire: 'pense', telechargement: 'indice', partage: 'pointe', suppression: 'indice', connexion: 'salut', deconnexion: 'visiere', sombre: 'lampe', clair: 'idee', bouton: 'cherche', clic: 'coche', menu: 'indice', cache: 'cacheFoulard', sommeil: 'dort',
    },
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
      depot: ["Nouvelle pièce au dossier. Coché !", "Enfin un indice solide !"],
      recherche: ["Je suis sur une piste !", "Par ici… non, par là !"],
      coeur: ["Euh… merci. Je rougis, là ?", "Ça, je ne l'avais pas vu venir."],
      vote: ["Intéressant, ton choix…", "Tu votes ça ? Je note."],
      note: ["Et pourquoi pas une étoile de plus ?", "Je compare avec les autres notes."],
      commentaire: ["Cette phrase soulève une question…", "Continue, ça devient intéressant."],
      telechargement: ["Je relève tes empreintes sur la copie !", "Un document de plus à analyser."],
      partage: ["Suivons où mène ce lien !", "Qui va le lire en premier ?"],
      suppression: ["Disparu sans laisser de trace…", "Je vérifie la corbeille, au cas où."],
      connexion: ["Identité vérifiée !", "Je t'ai reconnu tout de suite."],
      deconnexion: ["Je te suis des yeux jusqu'à la porte.", "Où vas-tu comme ça ?"],
      sombre: ["Ma torche ! L'enquête continue.", "C'est la nuit qu'on trouve le mieux."],
      clair: ["Tout s'éclaire !", "On y voit enfin clair."],
    },
  },
  /** Le blagueur : détendu, toujours partant pour une pause. */
  yao: {
    prenom: 'Yao',
    actions: ['danse', 'claque', 'etire', 'siffle', 'pouce'],
    gestes: ['danse', 'claque', 'hausse', 'pouce'],
    rythme: 1.1,
    reactions: {
      approche: 'salut', insiste: 'boude', reveil: 'etire', bravo: 'danse', oups: 'siffle', depot: 'danse', recherche: 'visiere', coeur: 'pouce', vote: 'pancarte', note: 'claque', commentaire: 'hausse', telechargement: 'pouce', partage: 'danse', suppression: 'coeurMain', connexion: 'claque', deconnexion: 'salut', sombre: 'dort', clair: 'soleil', bouton: 'claque', clic: 'danse', menu: 'pouce', cache: 'cacheMaillot', sommeil: 'dort',
    },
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
      depot: ["Et c'est le but !", "Travail déposé, pause méritée !"],
      recherche: ["Je regarde au loin… rien. Ah si !", "Tu cherches mes clés aussi ?"],
      coeur: ["Validé par Yao.", "Ça, c'est un bon geste !"],
      vote: ["Votez pour moi ! Ah, c'est pas ça ?", "J'ai sorti la pancarte !"],
      note: ["Moi, j'aurais mis vingt sur vingt.", "Le public est en feu !"],
      commentaire: ["J'allais dire pareil. Presque.", "Longue vie au débat !"],
      telechargement: ["Dans la poche !", "Tu le lis et tu me résumes ?"],
      partage: ["Fais tourner !", "Balance dans le groupe !"],
      suppression: ["Une minute de silence. Bon, dix secondes.", "Il était jeune."],
      connexion: ["Le match peut commencer !", "Ah, l'équipe est au complet !"],
      deconnexion: ["Tu pars déjà ? J'allais bosser.", "Allez, à la prochaine !"],
      sombre: ["Lumière éteinte ? Je dors.", "Zzz… Hein ? Je révisais."],
      clair: ["Lunettes de soleil, obligatoire.", "Qui a allumé le stade ?"],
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
