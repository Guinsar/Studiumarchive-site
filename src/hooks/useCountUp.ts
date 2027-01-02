import { useEffect, useRef, useState } from 'react';
import { usePause } from '@/lib/bonhommes';

const DURATION = 700;

/** Fait défiler un nombre jusqu'à sa nouvelle valeur, sauf si les animations sont arrêtées. */
export const useCountUp = (value: number) => {
  const pause = usePause();
  const [shown, setShown] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const from = current.current;
    if (pause || from === value) {
      current.current = value;
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / DURATION));
      current.current = from + (value - from) * (1 - (1 - progress) ** 3);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, pause]);

  return shown;
};
