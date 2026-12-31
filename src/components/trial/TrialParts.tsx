import { Check } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Side, Trial } from '@/lib/trial';

export const SIDES: Record<Side, { label: string; color: string }> = {
  pour: { label: 'Pour', color: '#065f46' },
  contre: { label: 'Contre', color: '#9f1239' },
};

export const verdictDate = (iso: string) => format(new Date(iso), "EEEE d MMMM 'à' H 'h' mm", { locale: fr }).replace(' h 00', ' h');

/** Les deux boutons de vote. Celui du camp choisi reste marqué. */
export const VoteButtons = ({ trial, disabled, onVote }: { trial: Trial; disabled?: boolean; onVote: (side: Side) => void }) => (
  <div role="group" aria-label="Votre camp" className="grid grid-cols-2 gap-3">
    {(['pour', 'contre'] as const).map((side) => {
      const chosen = trial.my_vote === side;
      return (
        <button
          key={side}
          type="button"
          disabled={disabled}
          aria-pressed={chosen}
          onClick={() => !chosen && onVote(side)}
          style={{ backgroundColor: SIDES[side].color }}
          className={`flex min-h-14 items-center justify-center gap-2 px-4 py-3 text-lg font-semibold text-white transition focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#1e3a8a] disabled:cursor-wait ${
            side === 'pour' ? 'rounded-[1.4rem_0.2rem_0.2rem_1.4rem]' : 'rounded-[0.2rem_1.4rem_1.4rem_0.2rem]'
          } ${trial.my_vote && !chosen ? 'opacity-75 hover:opacity-100' : 'hover:brightness-125'}`}
        >
          {chosen && <Check className="h-5 w-5" aria-hidden="true" />}
          {SIDES[side].label}
        </button>
      );
    })}
  </div>
);

/** Partage des voix, avec les nombres écrits. */
export const Balance = ({ pour, contre }: { pour: number; contre: number }) => {
  const total = pour + contre;
  return (
    <div>
      <div aria-hidden="true" className="flex h-4 overflow-hidden rounded-[0.2rem_0.6rem_0.2rem_0.6rem] bg-slate-300">
        <span className="transition-[width] duration-500" style={{ width: `${total ? (pour / total) * 100 : 0}%`, backgroundColor: SIDES.pour.color }} />
        <span className="transition-[width] duration-500" style={{ width: `${total ? (contre / total) * 100 : 0}%`, backgroundColor: SIDES.contre.color }} />
      </div>
      <p className="mt-2 flex justify-between text-sm font-semibold">
        <span>Pour : {pour}</span>
        <span>Contre : {contre}</span>
      </p>
    </div>
  );
};
