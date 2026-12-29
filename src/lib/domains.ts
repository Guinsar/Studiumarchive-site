export interface DomainInfo {
  slug: string;
  name: string;
  description: string;
}

export const DOMAINS: DomainInfo[] = [
  {
    slug: 'medecine',
    name: 'Médecine',
    description:
      'Mémoires, thèses et travaux de recherche en médecine partagés par des étudiants, de la Licence au Doctorat.',
  },
  {
    slug: 'droit',
    name: 'Droit',
    description:
      'Travaux académiques en droit : droit civil, pénal, constitutionnel, des affaires et international.',
  },
  {
    slug: 'economie',
    name: 'Économie',
    description:
      'Analyses économiques, mémoires de gestion et études de marché réalisés par des étudiants.',
  },
  {
    slug: 'ingenierie',
    name: 'Ingénierie',
    description:
      'Projets de fin d’études, rapports techniques et mémoires d’ingénierie toutes spécialités.',
  },
  {
    slug: 'informatique',
    name: 'Informatique',
    description:
      'Travaux en informatique : développement, réseaux, intelligence artificielle et cybersécurité.',
  },
  {
    slug: 'sciences-exactes',
    name: 'Sciences Exactes',
    description:
      'Mémoires et recherches en mathématiques, physique, chimie et biologie.',
  },
];

export const domainBySlug = (slug?: string) => DOMAINS.find((d) => d.slug === slug);
export const slugForDomain = (name: string) => DOMAINS.find((d) => d.name === name)?.slug;
