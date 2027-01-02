const COULEURS = ['#ffc93c', '#9f1239', '#065f46', '#1e3a8a', '#9a3412', '#4c1d95'];
const GRAINS = Array.from({ length: 10 }, (_, index) => {
  const angle = (index / 10) * 2 * Math.PI;
  const distance = index % 2 ? 30 : 42;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, couleur: COULEURS[index % COULEURS.length] };
});

/** Petite gerbe de confettis autour d'un bouton. Changer `coup` la relance ; 0 n'affiche rien. */
export const Eclat = ({ coup }: { coup: number }) =>
  coup === 0 ? null : (
    <span key={coup} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10">
      {GRAINS.map(({ x, y, couleur }) => (
        <span
          key={`${x}${y}`}
          className="grain absolute -ml-1 -mt-1 h-2 w-2 rounded-[1px_3px_1px_3px]"
          style={{ backgroundColor: couleur, '--x': `${x}px`, '--y': `${y}px` } as React.CSSProperties}
        />
      ))}
    </span>
  );
