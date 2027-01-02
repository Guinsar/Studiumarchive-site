export const MAX_ANGLE = 18;

/** Inclinaison de la balance en degrés : négative quand elle penche vers « pour », à gauche. */
export const balanceAngle = (pour: number, contre: number) => {
  const total = pour + contre;
  return total ? ((contre - pour) / total) * MAX_ANGLE : 0;
};
