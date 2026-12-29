import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

type Decision = 'accepted' | 'rejected';

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  accepted: 'Accepté',
  rejected: 'Rejeté',
};

export const ReportsPanel = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data: reports = [], isLoading, error } = useQuery({
    queryKey: ['admin', 'reports'],
    queryFn: async () => {
      const { data, error: reportsError } = await supabase
        .from('reports')
        .select('*, documents(title)')
        .order('created_at', { ascending: false });
      if (reportsError) throw reportsError;
      // Les signalements en attente passent devant, du plus récent au plus ancien.
      return [...data].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));
    },
  });

  const decide = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Decision }) => {
      const { error: updateError } = await supabase
        .from('reports')
        .update({
          status,
          resolution_note: notes[id]?.trim() || null,
          resolved_by: user!.id,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (updateError) throw updateError;
    },
    onSuccess: async (_, { status }) => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] });
      toast({ title: status === 'accepted' ? 'Signalement accepté' : 'Signalement rejeté' });
    },
    onError: () => {
      toast({ title: 'Erreur', description: "La décision n'a pas été enregistrée.", variant: 'destructive' });
    },
  });

  if (isLoading) return <p className="text-academic-slate">Chargement des signalements...</p>;
  if (error) return <p role="alert" className="text-destructive">Impossible de charger les signalements.</p>;
  if (reports.length === 0) return <p className="text-academic-slate">Aucun signalement.</p>;

  return (
    <div className="space-y-3">
      <p className="text-sm text-academic-slate">
        Accepter un signalement ne supprime pas le document : la suppression reste une action séparée.
      </p>
      {reports.map((report) => (
        <Card key={report.id} className="border-0 bg-white/90 shadow-sm">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link to={`/document/${report.document_id}`} className="font-medium text-academic-navy hover:underline">
                  {report.documents?.title ?? 'Document'}
                </Link>
                <p className="text-sm text-academic-slate">
                  {report.reason} · {new Date(report.created_at).toLocaleDateString('fr-FR')}
                </p>
              </div>
              <Badge variant={report.status === 'pending' ? 'default' : 'secondary'}>
                {STATUS_LABELS[report.status] ?? report.status}
              </Badge>
            </div>
            {report.details && <p className="text-sm text-academic-slate whitespace-pre-wrap">{report.details}</p>}
            {report.status === 'pending' ? (
              <>
                <Textarea
                  aria-label="Note de décision"
                  placeholder="Note de décision (facultatif)"
                  value={notes[report.id] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [report.id]: e.target.value }))}
                  rows={2}
                />
                <div className="flex gap-2">
                  <Button size="sm" disabled={decide.isPending} onClick={() => decide.mutate({ id: report.id, status: 'accepted' })}>
                    <Check className="h-4 w-4 mr-1" /> Accepter
                  </Button>
                  <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => decide.mutate({ id: report.id, status: 'rejected' })}>
                    <X className="h-4 w-4 mr-1" /> Rejeter
                  </Button>
                </div>
              </>
            ) : (
              report.resolution_note && <p className="text-sm text-academic-slate">Note : {report.resolution_note}</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
