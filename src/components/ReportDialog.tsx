import { useState } from 'react';
import { Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

const REASONS = [
  'Plagiat',
  'Document illisible ou corrompu',
  'Contenu inapproprié',
  'Mauvais classement (domaine ou niveau)',
  'Violation de droits d’auteur',
  'Autre',
];

interface ReportDialogProps {
  documentId: string;
  variant?: 'icon' | 'button';
}

export const ReportDialog = ({ documentId, variant = 'button' }: ReportDialogProps) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!user) {
      toast({
        title: 'Connexion requise',
        description: 'Connectez-vous pour signaler un document.',
        variant: 'destructive',
      });
      return;
    }
    setSending(true);
    const { error } = await supabase.from('reports').insert({
      document_id: documentId,
      reporter_id: user.id,
      reason,
      details: details.trim() || null,
    });
    setSending(false);
    if (error) {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' });
      return;
    }
    setOpen(false);
    setDetails('');
    toast({ title: 'Signalement envoyé', description: 'Notre équipe va examiner ce document.' });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {variant === 'icon' ? (
          <Button variant="ghost" size="icon" aria-label="Signaler ce document">
            <Flag className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="ghost" size="sm">
            <Flag className="h-4 w-4 mr-2" /> Signaler
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Signaler ce document</DialogTitle>
          <DialogDescription>
            Dites-nous ce qui ne va pas. Un administrateur ou un intervenant examinera votre signalement.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Motif</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger aria-label="Raison du signalement">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover z-[100]">
                {REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-details">Précisions (facultatif)</Label>
            <Textarea
              id="report-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={800}
              placeholder="Expliquez brièvement le problème..."
            />
          </div>
          <Button onClick={submit} disabled={sending} className="w-full">
            {sending ? 'Envoi...' : 'Envoyer le signalement'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
