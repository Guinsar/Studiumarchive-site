import { useEffect } from 'react';
import { signaler } from '@/lib/bonhommes';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Une nouvelle page s'ouvre en haut ; le bouton Retour garde sa position. */
export const ScrollToTop = () => {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0);
    // Le champ de mot de passe a pu disparaître sans prévenir.
    signaler('decache');
  }, [pathname, type]);
  return null;
};
