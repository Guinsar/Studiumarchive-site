import { useState } from 'react';
import { ADAGES, PHRASES, pickIndex } from '@/lib/phrases';

const draw = (key: string, length: number) => {
  const name = `phrase-${key}`;
  let previous: number | null = null;
  try {
    const saved = localStorage.getItem(name);
    previous = saved === null ? null : Number(saved);
  } catch { /* Stockage indisponible : un tirage simple suffit. */ }
  const index = pickIndex(length, Number.isInteger(previous) ? previous : null);
  try {
    localStorage.setItem(name, String(index));
  } catch { /* Idem. */ }
  return index;
};

/** Une phrase au hasard, fixe tant que la page reste ouverte et différente à la visite suivante. */
export const usePhrase = (key: keyof typeof PHRASES): string => {
  const [index] = useState(() => draw(key, PHRASES[key].length));
  return PHRASES[key][index];
};

export const useAdage = () => {
  const [index] = useState(() => draw('adage', ADAGES.length));
  return ADAGES[index];
};
