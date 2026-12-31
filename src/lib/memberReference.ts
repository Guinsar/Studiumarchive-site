/** Référence courte d'un compte. Elle reste la même si le membre change de nom. */
export const memberReference = (userId: string) => userId.slice(0, 8);
