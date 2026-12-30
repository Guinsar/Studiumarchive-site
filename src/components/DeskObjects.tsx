/** Une plante et une tasse, posées sur la pile de livres. */
export const DeskObjects = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 320 92" className={`block ${className}`} aria-hidden="true">
    {/* plante */}
    <path d="M46 52C40 30 24 22 10 24c4 16 18 26 36 28Z" fill="#059669" />
    <path d="M46 52C44 26 52 10 66 4c8 18 0 38-20 48Z" fill="#047857" />
    <path d="M46 52c6-16 20-24 36-20-4 14-18 22-36 20Z" fill="#10b981" />
    <path d="M26 52h40l-5 40H31Z" fill="#be123c" />
    <path d="M22 48h48v11H22Z" fill="#9f1239" />
    {/* tasse */}
    <path d="M152 58h12a13 13 0 0 1 0 26h-12" fill="none" stroke="#1d4ed8" strokeWidth="7" />
    <path d="M104 48h52v30a14 14 0 0 1-14 14h-24a14 14 0 0 1-14-14Z" fill="#1d4ed8" />
    <path d="M104 60h52v9h-52Z" fill="#fff7e0" />
    <path d="M120 38c-8-9 8-13 0-24M140 38c-8-9 8-13 0-24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
  </svg>
);
