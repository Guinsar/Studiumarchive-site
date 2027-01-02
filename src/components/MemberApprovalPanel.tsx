import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Search, UserCheck, Users, UserX } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { memberReference } from '@/lib/memberReference';
import { useMemberCounts } from '@/hooks/useMemberCounts';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type ApprovalRow = Database['public']['Tables']['member_approvals']['Row'];
type Member = Pick<ProfileRow, 'id' | 'full_name' | 'email' | 'institution' | 'created_at'> & {
  approval: Pick<ApprovalRow, 'is_approved' | 'approved_at'> | null;
};

const PAGE_SIZE = 25;

export const MemberApprovalPanel = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('membres') || '';
  const normalizedSearch = search.trim();
  const pageParam = Number.parseInt(searchParams.get('membres_page') || '0', 10);
  const { data: counts, isLoading: pendingLoading } = useMemberCounts();
  const pendingIds = counts?.pending;
  // Sans choix de votre part : les comptes en attente s'il y en a, sinon tout le monde.
  const view = searchParams.get('tous');
  const showAll = view ? view === '1' : pendingIds?.length === 0;
  // Une recherche porte sur tout le monde.
  const onlyPending = !showAll && !normalizedSearch;
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 0;

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'member-approvals', normalizedSearch, page, onlyPending ? pendingIds : 'all'],
    enabled: !onlyPending || !!pendingIds,
    queryFn: async () => {
      if (onlyPending && !pendingIds!.length) return { members: [] as Member[], total: 0 };
      let profilesQuery = supabase
        .from('profiles')
        .select('id, full_name, email, institution, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .order('id')
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      if (onlyPending) profilesQuery = profilesQuery.in('id', pendingIds!);
      const term = normalizedSearch.replace(/[%_,]/g, '').trim();
      if (term) {
        profilesQuery = profilesQuery.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
      }

      const { data: profiles, error: profilesError, count } = await profilesQuery;
      if (profilesError) throw profilesError;
      if (!profiles?.length) return { members: [] as Member[], total: count ?? 0 };

      const { data: approvals, error: approvalsError } = await supabase
        .from('member_approvals')
        .select('user_id, is_approved, approved_at')
        .in('user_id', profiles.map((profile) => profile.id));

      if (approvalsError) throw approvalsError;

      return {
        members: profiles.map((profile) => ({
          ...profile,
          approval: approvals?.find((approval) => approval.user_id === profile.id) ?? null,
        })),
        total: count ?? profiles.length,
      };
    },
  });

  const approvalMutation = useMutation({
    mutationFn: async ({ userId, approved }: { userId: string; approved: boolean }) => {
      const { error: mutationError } = await supabase
        .from('member_approvals')
        .upsert({ user_id: userId, is_approved: approved }, { onConflict: 'user_id' });

      if (mutationError) throw mutationError;
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'member-approvals'] });
      await queryClient.invalidateQueries({ queryKey: ['membership-status'] });
      toast({
        title: variables.approved ? 'Membre validé' : 'Validation retirée',
        description: variables.approved
          ? 'Cette personne peut maintenant consulter les travaux et échanges des autres membres.'
          : 'Cette personne ne voit plus que ses propres contenus.',
      });
    },
    onError: (mutationError) => {
      toast({
        title: 'Modification impossible',
        description: mutationError instanceof Error ? mutationError.message : 'Une erreur est survenue.',
        variant: 'destructive',
      });
    },
  });

  const updateSearch = (value: string) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set('membres', value);
      else next.delete('membres');
      next.delete('membres_page');
      return next;
    }, { replace: true });
  };

  const updatePage = (nextPage: number) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (nextPage > 0) next.set('membres_page', String(nextPage));
      else next.delete('membres_page');
      return next;
    }, { replace: true });
  };

  const members = data?.members ?? [];
  const total = data?.total ?? 0;
  const hasNextPage = (page + 1) * PAGE_SIZE < total;

  return (
    <div className="space-y-4">
      <Card className="border-0 bg-white">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-academic-navy font-medium">
            <Users className="h-4 w-4" />
            Membres
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {counts && (
            <p className="font-display text-2xl text-academic-navy">
              {counts.total} {counts.total > 1 ? 'membres inscrits' : 'membre inscrit'}
              <span className="block font-sans text-base text-academic-slate">
                {counts.total - counts.pending.length} avec accès, {counts.pending.length} en attente
              </span>
            </p>
          )}
          <p className="text-sm text-academic-slate">
            Les membres validés peuvent consulter les travaux, commentaires et conversations des autres membres.
            Les comptes en attente restent limités à leurs propres contenus.
          </p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-academic-slate" />
            <Input
              aria-label="Rechercher un membre"
              placeholder="Rechercher par nom ou adresse e-mail"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
              className="bg-white pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <div role="group" aria-label="Membres affichés" className="flex flex-wrap gap-2">
        {[false, true].map((all) => (
          <Button
            key={String(all)}
            size="sm"
            variant={showAll === all ? 'secondary' : 'ghost'}
            aria-pressed={showAll === all}
            onClick={() => setSearchParams((previous) => {
              const next = new URLSearchParams(previous);
              next.set('tous', all ? '1' : '0');
              next.delete('membres_page');
              return next;
            }, { replace: true })}
          >
            {all ? `Tous les membres (${counts?.total ?? 0})` : `En attente (${pendingIds?.length ?? 0})`}
          </Button>
        ))}
      </div>

      {(isLoading || pendingLoading) && <p className="text-academic-slate">Chargement des membres...</p>}
      {error && (
        <p role="alert" className="text-destructive">
          Impossible de charger les membres : {error instanceof Error ? error.message : 'erreur inconnue'}.
        </p>
      )}
      {!isLoading && !pendingLoading && !error && members.length === 0 && (
        <p className="text-academic-slate">
          {normalizedSearch ? 'Aucun membre ne correspond à cette recherche.' : onlyPending ? 'Personne n\'attend. Tout est à jour !' : 'Aucun membre.'}
        </p>
      )}

      {members.map((member) => {
        const approved = member.approval?.is_approved ?? false;
        const isStaff = counts?.staff.includes(member.id) ?? false;
        return (
          <Card key={member.id} className="border-0 bg-white">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-academic-navy">{member.full_name || member.email || 'Utilisateur'}</p>
                  <Badge variant={approved || isStaff ? 'default' : 'secondary'}>
                    {isStaff ? 'Responsable' : approved ? 'Validé' : 'En attente'}
                  </Badge>
                </div>
                <p className="text-sm text-academic-slate truncate">{member.email || 'Adresse non renseignée'}</p>
                <p className="text-sm text-academic-slate">Réf. {memberReference(member.id)}</p>
                {member.institution && <p className="text-sm text-academic-slate">{member.institution}</p>}
                {approved && member.approval?.approved_at && (
                  <p className="text-xs text-academic-slate mt-1">
                    Validé le {format(new Date(member.approval.approved_at), 'd MMMM yyyy', { locale: fr })}
                  </p>
                )}
              </div>
              {!isStaff && <Button
                size="sm"
                variant={approved ? 'outline' : 'default'}
                disabled={approvalMutation.isPending}
                onClick={() => approvalMutation.mutate({ userId: member.id, approved: !approved })}
                className="shrink-0"
              >
                {approved ? <UserX className="h-4 w-4 mr-1" /> : <UserCheck className="h-4 w-4 mr-1" />}
                {approved ? 'Retirer la validation' : 'Valider le membre'}
              </Button>}
            </CardContent>
          </Card>
        );
      })}

      {(page > 0 || hasNextPage) && (
        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => updatePage(page - 1)}>
            Précédent
          </Button>
          <span className="text-sm text-academic-slate">Page {page + 1} · {total} membre(s)</span>
          <Button variant="outline" size="sm" disabled={!hasNextPage} onClick={() => updatePage(page + 1)}>
            Suivant
          </Button>
        </div>
      )}
    </div>
  );
};
