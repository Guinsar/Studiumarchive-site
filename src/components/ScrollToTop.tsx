import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Une nouvelle page s'ouvre en haut ; le bouton Retour garde sa position. */
export const ScrollToTop = () => {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0);
  }, [pathname, type]);
  return null;
};
