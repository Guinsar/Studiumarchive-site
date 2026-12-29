/** Un travail est visible des membres une fois publié. */
export const isPublished = (doc: { status?: string | null }) => !doc.status || doc.status === 'published';

export const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente de validation',
  published: 'Publié',
  rejected: 'À corriger',
};
