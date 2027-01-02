import { balanceAngle } from '@/lib/balance';
import { SIDES } from './TrialParts';

const Plateau = ({ x, angle, color }: { x: number; angle: number; color: string }) => (
  <g className="fleau" style={{ transform: `rotate(${-angle}deg)`, transformOrigin: `${x}px 30px` }}>
    <path d={`M${x} 30 L${x - 22} 78 M${x} 30 L${x + 22} 78`} stroke="currentColor" strokeWidth="2.5" fill="none" />
    <path d={`M${x - 27} 78 H${x + 27} A27 17 0 0 1 ${x - 27} 78 Z`} fill={color} />
  </g>
);

/** La balance de la justice. Sans les voix, elle reste droite et ne révèle rien. */
export const Justice = ({ pour, contre, className = 'h-32' }: { pour: number | null; contre: number | null; className?: string }) => {
  const angle = balanceAngle(pour ?? 0, contre ?? 0);
  return (
    <svg viewBox="0 0 240 130" aria-hidden="true" className={`mx-auto block max-w-full ${className}`}>
      <path d="M120 24 V118" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <path d="M84 124 H156" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
      <g className="fleau" style={{ transform: `rotate(${angle}deg)`, transformOrigin: '120px 30px' }}>
        <path d="M45 30 H195" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        <Plateau x={45} angle={angle} color={SIDES.pour.color} />
        <Plateau x={195} angle={angle} color={SIDES.contre.color} />
      </g>
      <circle cx="120" cy="30" r="9" fill="#ffc93c" stroke="currentColor" strokeWidth="4" />
    </svg>
  );
};
