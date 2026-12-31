import { useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTrialAction } from '@/hooks/useTrial';
import { supabase } from '@/integrations/supabase/client';
import { nextVerdictDate } from '@/lib/trial';

/** Ouvrir un procès, réservé aux administrateurs. */
export const OpenTrialForm = () => {
  const action = useTrialAction();
  const [question, setQuestion] = useState('');
  const [context, setContext] = useState('');
  const [endsAt, setEndsAt] = useState(() => format(nextVerdictDate(new Date()), "yyyy-MM-dd'T'HH:mm"));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    action.mutate({
      run: () => supabase.rpc('open_trial', {
        _question: question.trim(),
        _context: context.trim(),
        _ends_at: new Date(endsAt).toISOString(),
      }),
      success: "L'audience est ouverte",
    });
  };

  return (
    <form onSubmit={submit} className="forme-cadre max-w-2xl space-y-4 bg-white p-6 sm:p-8">
      <div>
        <h2 className="text-2xl text-academic-navy">Ouvrir un procès</h2>
        <p className="mt-1 text-academic-slate">Seuls les administrateurs voient ce formulaire. Les membres validés recevront une notification.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="trial-question">Question, à laquelle on répond pour ou contre *</Label>
        <Input
          id="trial-question"
          required
          minLength={10}
          maxLength={200}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Faut-il supprimer le recours administratif préalable ?"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="trial-context">Les faits, en quelques lignes</Label>
        <Textarea id="trial-context" rows={3} maxLength={800} value={context} onChange={(event) => setContext(event.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="trial-end">Verdict le *</Label>
        <Input id="trial-end" type="datetime-local" required value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="max-w-xs" />
      </div>
      <Button type="submit" disabled={action.isPending || question.trim().length < 10 || !endsAt}>Ouvrir l'audience</Button>
    </form>
  );
};
