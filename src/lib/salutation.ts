/** « Bonjour » le jour, « Bonsoir » à partir de 18 h et la nuit. */
export const salutation = (date = new Date()) => (date.getHours() >= 5 && date.getHours() < 18 ? 'Bonjour' : 'Bonsoir');

export interface ActivityItem {
  id: string;
  kind: 'membre' | 'travail' | 'commentaire' | 'conversation';
  text: string;
  link: string;
  at: string;
}

/** Les derniers événements, du plus récent au plus ancien. */
export const latest = (items: ActivityItem[], size = 8) =>
  [...items].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, size);
