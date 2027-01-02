import { Bonhomme } from '@/components/bonhommes/Bonhomme';
import { usePhrase } from '@/hooks/usePhrase';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MemberAvatar } from '@/components/MemberAvatar';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useMemberNames } from '@/hooks/useMemberNames';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';

export const RequestsSection = () => {
  const intro = usePhrase('requests');
  const { user } = useAuth();
  const { isAdmin } = useUserRole();
  const { isApproved, loading: membershipLoading } = useMembershipStatus();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');

  const { data: requests = [], isLoading, error } = useQuery({
    queryKey: ['requests'],
    enabled: !!user && isApproved,
    queryFn: async () => {
      const { data, error: requestsError } = await supabase
        .from('document_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (requestsError) throw requestsError;
      // Les demandes ouvertes passent devant.
      return [...data].sort((a, b) => Number(b.status === 'open') - Number(a.status === 'open'));
    },
  });
  const nameOf = useMemberNames(requests.map((request) => request.user_id));

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['requests'] });
    queryClient.invalidateQueries({ queryKey: ['home-community'] });
  };
  const onError = () =>
    toast({ title: 'Erreur', description: "L'action n'a pas été enregistrée. Réessayez.", variant: 'destructive' });

  const create = useMutation({
    mutationFn: async () => {
      const { error: insertError } = await supabase
        .from('document_requests')
        .insert({ user_id: user!.id, title: title.trim(), details: details.trim() || null });
      if (insertError) throw insertError;
    },
    onSuccess: () => {
      setTitle('');
      setDetails('');
      refresh();
      toast({ title: 'Demande publiée', reaction: 'recherche', description: "Vous serez prévenu dès qu'un travail y répond." });
    },
    onError,
  });

  const close = useMutation({
    mutationFn: async (id: string) => {
      const { error: closeError } = await supabase.rpc('close_document_request', { _request_id: id });
      if (closeError) throw closeError;
    },
    onSuccess: refresh,
    onError,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error: deleteError } = await supabase.from('document_requests').delete().eq('id', id);
      if (deleteError) throw deleteError;
    },
    onSuccess: refresh,
    onError,
  });

  if (membershipLoading) return <p className="text-academic-slate">Chargement...</p>;
  if (!isApproved) {
    return (
      <p className="forme-cadre bg-white p-6 text-academic-slate">
        Les demandes s'ouvriront dès qu'un responsable aura validé votre compte.
      </p>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.6fr]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate();
        }}
        className="space-y-4 forme-cadre bg-[#ffc93c] p-6 text-[#1e2a5e]"
      >
        <h2 className="text-3xl leading-tight">Je cherche…</h2>
        <p>{intro}</p>
        <div className="space-y-1.5">
          <Label htmlFor="request-title">Le sujet *</Label>
          <Input
            id="request-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Un exposé sur la notion de service public"
            minLength={3}
            maxLength={200}
            required
            className="border-0 bg-card text-foreground"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="request-details">Précisions</Label>
          <Textarea
            id="request-details"
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Niveau, matière, pour quand…"
            maxLength={1000}
            rows={3}
            className="border-0 bg-card text-foreground"
          />
        </div>
        <Button
          type="submit"
          disabled={create.isPending || title.trim().length < 3}
          className="w-full font-semibold"
        >
          Publier ma demande
        </Button>
      </form>

      <section>
        <h2 className="mb-4 text-2xl text-academic-navy">Ils cherchent</h2>
        {isLoading && <p className="text-academic-slate">Chargement des demandes...</p>}
        {error && <p role="alert" className="text-destructive">Impossible de charger les demandes.</p>}
        {!isLoading && !error && requests.length === 0 && (
          <div className="flex items-end gap-4 text-academic-slate">
            <Bonhomme nom="koffi" base="hausse" className="h-32 shrink-0" />
            <p className="pb-6">Personne ne cherche rien pour l'instant. Posez la première demande.</p>
          </div>
        )}
        <ul className="space-y-3">
          {requests.map((request) => {
            const open = request.status === 'open';
            const mine = request.user_id === user?.id;
            return (
              <li key={request.id} className={`flex gap-3 forme-cadre bg-white p-4 ${open ? '' : 'opacity-75'}`}>
                <MemberAvatar id={request.user_id} name={nameOf(request.user_id)} />
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-semibold text-academic-navy">{request.title}</h3>
                  <p className="text-sm text-academic-slate">
                    {nameOf(request.user_id)}, le {new Date(request.created_at).toLocaleDateString('fr-FR')}
                  </p>
                  {request.details && (
                    <p className="mt-2 whitespace-pre-wrap break-words text-academic-slate">{request.details}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {open && !mine && (
                      <Button asChild size="sm">
                        <Link to={`/?tab=submit&demande=${request.id}`}>
                          <Upload className="mr-2 h-4 w-4" /> J'ai ce travail
                        </Link>
                      </Button>
                    )}
                    {open && mine && (
                      <Button size="sm" variant="outline" disabled={close.isPending} onClick={() => close.mutate(request.id)}>
                        <Check className="mr-2 h-4 w-4" /> J'ai trouvé
                      </Button>
                    )}
                    {!open && (
                      <span className="flex items-center gap-1 text-sm font-semibold text-[#047857] dark:text-emerald-400">
                        <Check className="h-4 w-4" /> Trouvé
                      </span>
                    )}
                    {request.document_id && (
                      <Link to={`/document/${request.document_id}`} className="text-sm font-medium text-academic-blue hover:underline">
                        Voir le travail
                      </Link>
                    )}
                    {(mine || isAdmin) && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Supprimer la demande : ${request.title}`}
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(request.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
};
