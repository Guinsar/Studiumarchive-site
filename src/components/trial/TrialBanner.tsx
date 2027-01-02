import { Link } from 'react-router-dom';
import { Bonhomme } from '@/components/bonhommes/Bonhomme';
import { useTrial, useTrialAction } from '@/hooks/useTrial';
import { supabase } from '@/integrations/supabase/client';
import { bestArgument, verdictOf } from '@/lib/trial';
import { Justice } from './Justice';
import { Balance, VoteButtons, verdictDate } from './TrialParts';

const JUGE = ['juge', 'lire', 'gratte', 'pointe'] as const;

/** Le procès de la semaine, sur l'accueil : on vote sans changer de page. */
export const TrialBanner = () => {
  const { data } = useTrial();
  const action = useTrialAction();
  const trial = data?.trial;
  if (!trial) return null;
  const best = trial.ended ? bestArgument(trial.arguments) : null;

  return (
    <section
      style={{ '--pli-couleur': '#9f1239' } as React.CSSProperties}
      className="forme-pli grid items-end gap-x-8 bg-[#ffc93c] px-6 pt-8 text-[#1e2a5e] sm:px-10 md:grid-cols-[1fr_auto]"
    >
      <div className="min-w-0 pb-8 pr-6">
        <h2 className="font-sans text-base font-semibold">{trial.ended ? 'Le verdict est rendu' : 'Le procès de la semaine'}</h2>
        <p className="mt-2 break-words font-display text-2xl font-bold leading-snug sm:text-3xl sm:leading-snug">{trial.question}</p>
        <div className="mt-5 max-w-md">
          {trial.ended ? (
            <>
              <p className="mb-3 text-lg font-semibold">{verdictOf(trial.pour ?? 0, trial.contre ?? 0)}</p>
              <Justice pour={trial.pour} contre={trial.contre} className="mb-2 h-28" />
              <Balance pour={trial.pour ?? 0} contre={trial.contre ?? 0} />
            </>
          ) : (
            <>
              <VoteButtons
                trial={trial}
                disabled={action.isPending}
                onVote={(side) => action.mutate({ run: () => supabase.rpc('vote_trial', { _trial_id: trial.id, _side: side }), reaction: 'vote' })}
              />
              {trial.my_vote
                ? (
                  <div className="mt-4">
                    <Justice pour={trial.pour} contre={trial.contre} className="mb-2 h-28" />
                    <Balance pour={trial.pour ?? 0} contre={trial.contre ?? 0} />
                  </div>
                )
                : <p className="mt-3 text-sm">Votez pour découvrir le partage des voix. Verdict {verdictDate(trial.ends_at)}.</p>}
            </>
          )}
        </div>
        {best && <p className="mt-4 max-w-prose break-words">Meilleur argument : « {best.content} »</p>}
        <Link to="/?tab=trial" className="mt-5 inline-block font-semibold underline">
          {trial.ended ? 'Relire les débats' : trial.my_vote ? 'Plaider dans la salle' : 'Lire les arguments'}
        </Link>
      </div>
      <div aria-hidden="true" className="hidden justify-self-end pr-6 md:block">
        <Bonhomme nom="maitre" base={trial.ended ? 'juge' : 'repos'} actions={JUGE} className="mx-auto block h-40" />
        <div className="h-12 w-56 bg-[#7c4a12]" />
      </div>
    </section>
  );
};
