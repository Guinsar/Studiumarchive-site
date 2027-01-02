import { useEffect, useRef, useState } from 'react';

interface EtapesProps {
  steps: { title: string; text: string }[];
}

// Une seule fois par visite : revenir à l'accueil ne rejoue pas l'animation.
let dejaVues = false;

/** Les étapes apparaissent l'une après l'autre quand on arrive dessus. */
export const Etapes = ({ steps }: EtapesProps) => {
  const list = useRef<HTMLOListElement>(null);
  const [state, setState] = useState<'attente' | 'entree' | 'fixe'>(
    dejaVues || typeof IntersectionObserver === 'undefined' ? 'fixe' : 'attente',
  );

  useEffect(() => {
    if (state !== 'attente' || !list.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      dejaVues = true;
      setState('entree');
    }, { threshold: 0.15 });
    observer.observe(list.current);
    return () => observer.disconnect();
  }, [state]);

  return (
    <ol ref={list} className="mt-6 grid gap-6 md:grid-cols-3">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className={state === 'attente' ? 'etape-attente' : state === 'entree' ? 'etape-entree' : ''}
          style={{ '--delai': `${index * 220}ms` } as React.CSSProperties}
        >
          <span
            className="etape-numero inline-block rounded-t-lg bg-[#ffc93c] px-5 py-1 font-display text-2xl font-bold text-[#1e2a5e]"
            style={{ marginLeft: `${index * 2.5}rem` }}
          >
            {index + 1}
          </span>
          <div className="relative rounded-b-lg border-t-4 border-[#ffc93c] bg-white p-6">
            <h3 className="text-lg font-semibold text-academic-navy">{step.title}</h3>
            <p className="mt-1 text-academic-slate">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
};
