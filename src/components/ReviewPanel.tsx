import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { WorkTypeSelect } from '@/components/WorkTypeSelect';
import { SubjectBlock } from '@/components/SubjectBlock';
import { Tampon } from '@/components/animations/Tampon';
import { PdfPreview } from '@/components/PdfPreview';
import { toast } from '@/hooks/use-toast';
import { useMemberNames } from '@/hooks/useMemberNames';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type Document = Database['public']['Tables']['documents']['Row'];

interface ReviewPanelProps {
  documents: Document[];
  onReviewed: (id: string, changes: Partial<Document>) => void;
}

export const ReviewPanel = ({ documents, onReviewed }: ReviewPanelProps) => {
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [stamped, setStamped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nameOf = useMemberNames(documents.map((doc) => doc.user_id));

  const review = async (doc: Document, status: 'published' | 'rejected') => {
    setBusy(true);
    const { error } = await supabase.rpc('review_document', {
      _document_id: doc.id,
      _status: status,
      _note: status === 'rejected' ? note.trim() : undefined,
    });
    if (error) {
      setBusy(false);
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' });
      return;
    }
    setRejecting(null);
    setNote('');
    const finish = () => {
      setBusy(false);
      setStamped(null);
      onReviewed(doc.id, { status, review_note: status === 'rejected' ? note.trim() : null });
    };
    // Le tampon reste visible un instant avant que la fiche quitte la liste.
    if (status === 'published') {
      setStamped(doc.id);
      window.setTimeout(finish, 1700);
    } else finish();
    toast({
      title: status === 'published' ? 'Travail publié' : "Travail renvoyé à l'auteur",
      description: "L'auteur est prévenu par une notification.",
    });
  };

  if (documents.length === 0) return <p className="text-academic-slate">Aucun travail à valider.</p>;

  return (
    <div className="space-y-3">
      {documents.map((doc) => (
        <Card key={doc.id} className={`relative border-0 bg-white ${stamped === doc.id ? 'secousse' : ''}`}>
          {stamped === doc.id && <Tampon date={new Date()} className="bottom-4 right-5" />}
          <CardContent className="p-4 space-y-3">
            <div>
              <Link to={`/document/${doc.id}`} className="font-medium text-academic-navy hover:underline">{doc.title}</Link>
              <p className="text-sm text-academic-slate">
                {nameOf(doc.user_id)} · {doc.domain} · {doc.level} · {doc.institution || 'Sans établissement'} ·{' '}
                {new Date(doc.created_at).toLocaleDateString('fr-FR')}
              </p>
              {doc.description && <p className="text-sm text-academic-slate mt-2 line-clamp-3">{doc.description}</p>}
            </div>

            <SubjectBlock doc={doc} />

            <WorkTypeSelect
              documentId={doc.id}
              title={doc.title}
              value={doc.work_type}
              onChanged={(work_type) => onReviewed(doc.id, { work_type })}
            />

            {rejecting === doc.id ? (
              <div className="space-y-2">
                <Textarea
                  aria-label="Motif du refus"
                  placeholder="Expliquez à l'auteur ce qu'il doit corriger"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  autoFocus
                />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="destructive" disabled={busy || !note.trim()} onClick={() => review(doc, 'rejected')}>
                    Envoyer le refus
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRejecting(null)}>Annuler</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {doc.file_url && (
                  <PdfPreview
                    fileUrl={doc.file_url}
                    title={doc.title}
                    trigger={<Button size="sm" variant="outline"><Eye className="h-4 w-4 mr-1" /> Lire</Button>}
                  />
                )}
                <Button size="sm" disabled={busy} onClick={() => review(doc, 'published')}>
                  <Check className="h-4 w-4 mr-1" /> Publier
                </Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => { setNote(''); setRejecting(doc.id); }}>
                  <X className="h-4 w-4 mr-1" /> Refuser
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
