export const MAX_FILE_SIZE = 20 * 1024 * 1024;

/**
 * Vérifie le fichier choisi. Certains appareils n'indiquent pas le type d'un PDF :
 * on se fie alors à l'extension, puis à la signature « %PDF- » du contenu.
 */
export const preparePdf = async (file: File): Promise<File> => {
  if (file.size > MAX_FILE_SIZE) throw new Error('file_too_large');
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') throw new Error('not_a_pdf');

  // Lire tout de suite le contenu évite aussi de perdre un fichier ouvert depuis Drive ou WhatsApp.
  const bytes = await file.arrayBuffer();
  const start = new TextDecoder('latin1').decode(bytes.slice(0, 1024));
  if (!start.includes('%PDF-')) throw new Error('not_a_pdf');

  return new File([bytes], file.name, { type: 'application/pdf' });
};

/** Traduit une erreur de dépôt en message utile pour le membre. */
export const describeSubmissionError = (error: unknown): string => {
  const { message = '', code = '' } = (error ?? {}) as { message?: string; code?: string };

  if (message === 'file_too_large' || /maximum allowed size/i.test(message)) {
    return 'Le fichier dépasse 20 Mo. Réduisez sa taille puis réessayez.';
  }
  if (message === 'not_a_pdf' || /mime type/i.test(message)) {
    return "Ce fichier n'est pas un PDF valide. Depuis Word, utilisez « Enregistrer sous », puis PDF.";
  }
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return "La connexion a été interrompue pendant l'envoi. Vérifiez votre réseau puis réessayez.";
  }
  if (/jwt|token/i.test(message)) {
    return 'Votre session a expiré. Déconnectez-vous, reconnectez-vous, puis réessayez.';
  }
  return `Le dépôt a échoué. Détail à transmettre : ${[code, message].filter(Boolean).join(' - ') || 'erreur inconnue'}`;
};
