import { useState } from 'react';
import { ThumbsUp, Trash2 } from 'lucide-react';
import { Bonhomme } from '@/components/bonhommes/Bonhomme';
import { AuthorLink } from '@/components/AuthorLink';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { useMemberNames } from '@/hooks/useMemberNames';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { useTrial, useTrialAction } from '@/hooks/useTrial';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';
import { bestArgument, verdictOf, type Side } from '@/lib/trial';
import { OpenTrialForm } from './OpenTrialForm';
import { Justice } from './Justice';
import { Balance, SIDES, VoteButtons, verdictDate } from './TrialParts';

const JUGE = ['juge', 'lire', 'gratte', 'pointe'] as const;
const MIN = 20;
const MAX = 600;

/** La salle d'audience : la question, les deux camps et leurs arguments. */
export const TrialSection = () => {
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const { isApproved, isStaff, loading: membershipLoading } = useMembershipStatus();
  const { data, isLoading, error } = useTrial();
  const action = useTrialAction();
  const [plea, setPlea] = useState('');
  const trial = data?.trial ?? null;
  const nameOf = useMemberNames((trial?.arguments ?? []).map((argument) => argument.user_id));

  if (membershipLoading || isLoading) return <p className="text-academic-slate">Ouverture de l'audience...</p>;
  if (!isApproved) return <p className="text-academic-slate">Le procès s'ouvrira à vous dès que votre compte sera validé.</p>;
  if (error) return <p role="alert" className="text-destructive">Impossible d'ouvrir la salle d'audience. Rechargez la page.</p>;
  if (data === null) return <p className="text-academic-slate">Les procès ne sont pas encore activés sur le site.</p>;

  const mine = trial?.arguments.find((argument) => argument.user_id === user?.id);
  const best = trial?.ended ? bestArgument(trial.arguments) : null;
  const length = plea.trim().length;

  const vote = (side: Side) =>
    action.mutate({ run: () => supabase.rpc('vote_trial', { _trial_id: trial!.id, _side: side }), success: 'Votre voix compte', reaction: 'vote' });
  const plead = (event: React.FormEvent) => {
    event.preventDefault();
    action.mutate(
      { run: () => supabase.rpc('plead_trial', { _trial_id: trial!.id, _content: plea.trim() }), success: 'Argument versé aux débats', reaction: 'commentaire' },
      { onSuccess: () => setPlea('') },
    );
  };
  const close = (remove: boolean) => {
    const text = remove
      ? 'Supprimer ce procès, ses votes et ses arguments ? Cette action est définitive.'
      : 'Rendre le verdict maintenant ? Plus personne ne pourra voter.';
    if (window.confirm(text)) action.mutate({ run: () => supabase.rpc('close_trial', { _trial_id: trial!.id, _delete: remove }) });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {trial ? (
        <>
          <section className="rounded-[0.25rem_2rem_0_0] bg-[#1e2a5e] text-white">
            <div className="px-5 pt-8 text-center sm:px-10">
              <h2 className="font-sans text-base font-semibold text-[#ffc93c]">
                {trial.ended ? 'Le verdict est rendu' : `Verdict ${verdictDate(trial.ends_at)}`}
              </h2>
              <p className="mx-auto mt-3 max-w-3xl break-words font-display text-2xl font-bold leading-snug sm:text-4xl sm:leading-snug">{trial.question}</p>
              {trial.context && <p className="mx-auto mt-3 max-w-prose whitespace-pre-wrap break-words">{trial.context}</p>}
              {trial.ended && <p className="mt-5 font-display text-2xl font-bold text-[#ffc93c]">{verdictOf(trial.pour ?? 0, trial.contre ?? 0)}</p>}
            </div>
            <div aria-hidden="true" className="mt-16 flex items-end justify-around">
              <Bonhomme nom="yao" base={trial.my_vote === 'pour' ? 'bravo' : 'repos'} className="h-20 sm:h-32" />
              <span className="text-center">
                <span className="salle-clair inline-block align-bottom">
                  <Bonhomme nom="maitre" base={trial.ended ? 'juge' : 'repos'} actions={JUGE} className="block h-24 sm:h-36" />
                </span>
                <span className="block h-10 w-28 bg-[#7c4a12] sm:h-14 sm:w-52" />
              </span>
              <span className="salle-clair inline-block align-bottom">
                <Bonhomme nom="awa" sens={-1} base={trial.my_vote === 'contre' ? 'bravo' : 'repos'} className="block h-20 sm:h-32" />
              </span>
            </div>
            <div className="bg-white px-5 py-6 text-academic-navy sm:px-10">
              <div className="mx-auto max-w-xl space-y-4">
                <Justice pour={trial.pour} contre={trial.contre} className="h-36 sm:h-44" />
                {!trial.ended && <VoteButtons trial={trial} disabled={action.isPending} onVote={vote} />}
                {trial.pour !== null && trial.contre !== null
                  ? <Balance pour={trial.pour} contre={trial.contre} />
                  : <p className="text-center text-academic-slate">
                      Choisissez votre camp pour découvrir le partage des voix. Votre vote reste secret, sauf si vous plaidez.
                    </p>}
              </div>
            </div>
          </section>

          {!trial.ended && trial.my_vote && !mine && (
            <form onSubmit={plead} className="forme-cadre mx-auto max-w-2xl space-y-3 bg-white p-6 sm:p-8">
              <Label htmlFor="plea" className="text-lg font-semibold text-academic-navy">
                Votre argument pour le camp « {SIDES[trial.my_vote].label.toLowerCase()} »
              </Label>
              <Textarea
                id="plea"
                rows={4}
                maxLength={MAX}
                value={plea}
                onChange={(event) => setPlea(event.target.value)}
                placeholder="Une idée, une raison et, si possible, un arrêt ou un texte."
                aria-describedby="plea-help"
              />
              <p id="plea-help" className="text-sm text-academic-slate">
                Un seul argument par personne, entre {MIN} et {MAX} caractères ({length}). Votre nom sera affiché.
              </p>
              <Button type="submit" disabled={length < MIN || action.isPending}>Plaider</Button>
            </form>
          )}

          <div className="grid gap-8 md:grid-cols-2">
            {(['pour', 'contre'] as const).map((side) => {
              const list = trial.arguments.filter((argument) => argument.side === side);
              return (
                <section key={side} aria-label={`Arguments du camp ${SIDES[side].label}`} className="min-w-0">
                  <h3 className="inline-block rounded-t-lg px-5 py-2 font-display text-xl font-bold text-white" style={{ backgroundColor: SIDES[side].color }}>
                    {SIDES[side].label}
                  </h3>
                  <div className="space-y-3 border-t-4 pt-4" style={{ borderColor: SIDES[side].color }}>
                    {list.length === 0 && (
                      <p className="text-academic-slate">{trial.ended ? "Personne n'a plaidé dans ce camp." : 'La barre est libre. Qui se lance ?'}</p>
                    )}
                    {list.map((argument) => {
                      const own = argument.user_id === user?.id;
                      return (
                        <article key={argument.id} className="forme-fiche bg-white p-4">
                          {best?.id === argument.id && (
                            <p className="mb-3 w-fit bg-[#ffc93c] px-3 py-1 text-sm font-semibold text-[#1e2a5e]">Meilleur argument</p>
                          )}
                          <p className="whitespace-pre-wrap break-words text-academic-navy">{argument.content}</p>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <AuthorLink id={argument.user_id} name={nameOf(argument.user_id)} />
                            <span className="flex items-center gap-1">
                              {own || trial.ended ? (
                                <span className="px-2 text-sm text-academic-slate">
                                  {argument.supports} {argument.supports > 1 ? 'soutiens' : 'soutien'}
                                </span>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-pressed={argument.supported}
                                  disabled={action.isPending}
                                  onClick={() => action.mutate({ run: () => supabase.rpc('support_trial_argument', { _argument_id: argument.id }) })}
                                >
                                  <ThumbsUp className={`mr-2 h-4 w-4 ${argument.supported ? 'fill-[#ffc93c]' : ''}`} />
                                  Convaincant ({argument.supports})
                                </Button>
                              )}
                              {(own || isStaff) && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={own ? 'Retirer mon argument' : 'Retirer cet argument'}
                                  disabled={action.isPending}
                                  onClick={() => window.confirm('Retirer cet argument ?')
                                    && action.mutate({ run: () => supabase.rpc('remove_trial_argument', { _argument_id: argument.id }), success: 'Argument retiré' })}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center text-center">
          <Bonhomme nom="maitre" base="lire" className="h-40" />
          <h2 className="mt-4 text-2xl text-academic-navy">La salle d'audience est vide</h2>
          <p className="mt-2 text-academic-slate">Le prochain procès sera bientôt annoncé.</p>
        </div>
      )}

      {isAdmin && trial && !trial.ended && (
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" disabled={action.isPending} onClick={() => close(false)}>Rendre le verdict maintenant</Button>
          <Button variant="ghost" disabled={action.isPending} onClick={() => close(true)}>Supprimer ce procès</Button>
        </div>
      )}
      {isAdmin && (!trial || trial.ended) && <OpenTrialForm />}

      {!!data?.past.length && (
        <section>
          <h2 className="text-2xl text-academic-navy">Les affaires jugées</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {data.past.map((item) => (
              <li key={item.id} className="forme-fiche min-w-0 bg-white p-4 text-academic-navy">
                <p className="break-words font-semibold">{item.question}</p>
                <p className="mb-3 mt-1 text-academic-slate">{verdictOf(item.pour, item.contre)}</p>
                <Balance pour={item.pour} contre={item.contre} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
