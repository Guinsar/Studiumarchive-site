import { useEffect, useRef, useState } from 'react';

/** Compte les fois où `actif` devient vrai après un clic de cette personne, et non au chargement. */
export const useRebond = (actif: boolean) => {
  const clic = useRef(false);
  const [coup, setCoup] = useState(0);
  useEffect(() => {
    if (actif && clic.current) setCoup((previous) => previous + 1);
    clic.current = false;
  }, [actif]);
  return { coup, auClic: () => { clic.current = true; } };
};
