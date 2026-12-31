export type Side = 'pour' | 'contre';

export interface TrialArgument {
  id: string;
  user_id: string;
  side: Side;
  content: string;
  created_at: string;
  supports: number;
  supported: boolean;
}

export interface Trial {
  id: string;
  question: string;
  context: string | null;
  ends_at: string;
  ended: boolean;
  my_vote: Side | null;
  voters: number;
  /** Absents tant que le membre n'a pas choisi son camp. */
  pour: number | null;
  contre: number | null;
  arguments: TrialArgument[];
}

export interface TrialPage {
  trial: Trial | null;
  past: { id: string; question: string; pour: number; contre: number }[];
}

export const verdictOf = (pour: number, contre: number) => {
  if (pour + contre === 0) return "Personne n'a voté : l'affaire est classée.";
  if (pour === contre) return 'Partage des voix : la question reste ouverte.';
  return pour > contre ? "Le « pour » l'emporte." : "Le « contre » l'emporte.";
};

/** L'argument le plus soutenu, à condition que quelqu'un l'ait soutenu. */
export const bestArgument = (list: TrialArgument[]) => {
  const best = [...list].sort((a, b) => b.supports - a.supports || a.created_at.localeCompare(b.created_at))[0];
  return best && best.supports > 0 ? best : null;
};

/** Prochain dimanche à 20 h, en laissant au moins deux jours de débat. */
export const nextVerdictDate = (now: Date) => {
  const date = new Date(now);
  date.setHours(20, 0, 0, 0);
  do date.setDate(date.getDate() + 1);
  while (date.getDay() !== 0 || date.getTime() - now.getTime() < 2 * 86_400_000);
  return date;
};
