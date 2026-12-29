export type TagVariant = 'default' | 'domain' | 'level';

const PARAM: Record<TagVariant, string> = {
  domain: 'domaine',
  level: 'niveau',
  default: 'search',
};

/** Adresse de la bibliothèque filtrée sur un domaine, un niveau ou un mot-clé. */
export const libraryUrlForTag = (tag: string, variant: TagVariant = 'default') =>
  `/?${new URLSearchParams({ tab: 'library', [PARAM[variant]]: tag })}`;
