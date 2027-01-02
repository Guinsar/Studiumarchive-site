import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Constants, type Database } from '@/integrations/supabase/types';
import { deleteOwnDocument } from '@/lib/documentFiles';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { SubjectFields } from '@/components/SubjectFields';
import { subjectColumns } from '@/lib/subjects';
import { WORK_TYPES, isCitable, workTypeLabel } from '@/lib/workTypes';
import { describeSubmissionError, preparePdf } from '@/lib/submission';

type Document = Database['public']['Tables']['documents']['Row'];

interface AuthorDocumentActionsProps {
  document: Document;
  onChanged: () => void;
}

const toForm = (doc: Document) => ({
  title: doc.title,
  institution: doc.institution ?? '',
  year: doc.year ? String(doc.year) : '',
  domain: doc.domain,
  level: doc.level,
  workType: doc.work_type ?? '',
  description: doc.description ?? '',
  keywords: (doc.keywords ?? []).join(', '),
});

const toSubject = (doc: Document) => ({
  course: doc.course ?? '',
  assignment: doc.assignment ?? '',
  examSession: doc.exam_session ?? '',
});

const selectClass = 'w-full px-3 py-2 border rounded-md bg-background text-sm';

/** Corriger ou retirer un travail, réservé à son auteur. */
export const AuthorDocumentActions = ({ document: doc, onChanged }: AuthorDocumentActionsProps) => {
  const [open, setOpen] = useState(false);
  const { isStaff } = useMembershipStatus();
  const [form, setForm] = useState(() => toForm(doc));
  const [subject, setSubject] = useState(() => toSubject(doc));
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const openDialog = () => {
    setForm(toForm(doc));
    setSubject(toSubject(doc));
    setFile(null);
    setOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    let newPath: string | null = null;
    try {
      if (file) {
        const pdf = await preparePdf(file);
        const path = `${doc.user_id}/${Date.now()}.pdf`;
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(path, pdf, { contentType: 'application/pdf', upsert: false });
        if (uploadError) throw uploadError;
        newPath = path;
      }

      const typeChanged = !!form.workType && form.workType !== doc.work_type;
      if (typeChanged) {
        const { error: typeError } = await supabase.rpc('set_document_work_type', {
          _document_id: doc.id,
          _work_type: form.workType,
        });
        if (typeError) throw typeError;
      }

      const { error } = await supabase
        .from('documents')
        .update({
          title: form.title.trim(),
          institution: form.institution.trim() || null,
          year: form.year ? parseInt(form.year) : null,
          domain: form.domain,
          level: form.level,
          description: form.description.trim() || null,
          keywords: form.keywords.split(',').map((keyword) => keyword.trim()).filter(Boolean),
          // Absent tant que la base ne connaît pas les sujets.
          ...(doc.course !== undefined ? subjectColumns(subject, form.workType) : {}),
          ...(newPath ? { file_url: newPath } : {}),
        })
        .eq('id', doc.id);
      if (error) throw error;

      // L'ancien PDF n'est plus utilisé par aucune fiche.
      if (newPath && doc.file_url) await supabase.storage.from('documents').remove([doc.file_url]);

      setOpen(false);
      toast({
        title: 'Travail mis à jour',
        description: !isStaff && (newPath || doc.status === 'rejected' || (typeChanged && isCitable({ work_type: form.workType }))) ? 'Il repasse en attente de validation.' : undefined,
      });
      onChanged();
    } catch (error) {
      if (newPath) await supabase.storage.from('documents').remove([newPath]);
      console.error('Error updating document:', error);
      toast({ title: 'Modification impossible', description: describeSubmissionError(error), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteOwnDocument(doc);
      toast({ title: 'Travail retiré', reaction: 'suppression' });
      onChanged();
    } catch (error) {
      console.error('Error deleting document:', error);
      toast({ title: 'Suppression impossible', description: 'Le travail est toujours en ligne. Réessayez.', variant: 'destructive' });
    }
  };

  const field = (name: keyof typeof form) => ({
    id: `edit-${name}`,
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((previous) => ({ ...previous, [name]: e.target.value })),
  });

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={openDialog}>
        <Pencil className="h-4 w-4 mr-1" /> Modifier
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="sm" variant="outline" className="text-destructive">
            <Trash2 className="h-4 w-4 mr-1" /> Retirer
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retirer ce travail ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {doc.title} », son PDF, ses notes et ses commentaires seront supprimés définitivement du site.
              Les copies déjà téléchargées par d'autres membres restent chez eux.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Retirer définitivement</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Modifier le travail</DialogTitle>
            <DialogDescription>Un PDF remplacé doit être validé de nouveau avant d'être visible.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1"><Label htmlFor="edit-title">Titre *</Label><Input {...field('title')} required /></div>
            <div className="space-y-1"><Label htmlFor="edit-institution">Établissement</Label><Input {...field('institution')} /></div>
            <div className="space-y-1"><Label htmlFor="edit-year">Année</Label><Input {...field('year')} type="number" min="1900" max="2100" /></div>
            {/* Absent tant que la base ne connaît pas les types. */}
            {doc.work_type !== undefined && (
              <div className="space-y-1">
                <Label htmlFor="edit-workType">Type de travail</Label>
                <select {...field('workType')} className={selectClass}>
                  {!doc.work_type && <option value="" disabled>À préciser</option>}
                  {WORK_TYPES.map((type) => <option key={type} value={type}>{workTypeLabel(type)}</option>)}
                </select>
                {!isStaff && form.workType !== doc.work_type && isCitable({ work_type: form.workType }) && (
                  <p className="text-sm text-muted-foreground">
                    Un mémoire ou une thèse peut être cité : votre travail sera validé de nouveau avant d'être visible.
                  </p>
                )}
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="edit-domain">Domaine</Label>
              <select {...field('domain')} className={selectClass}>
                {Constants.public.Enums.domain_type.map((domain) => <option key={domain}>{domain}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-level">Niveau</Label>
              <select {...field('level')} className={selectClass}>
                {Constants.public.Enums.level_type.map((level) => <option key={level}>{level}</option>)}
              </select>
            </div>
            {doc.course !== undefined && (
              <SubjectFields idPrefix="edit-subject" value={subject} onChange={setSubject} workType={form.workType} domain={form.domain} />
            )}
            <div className="space-y-1"><Label htmlFor="edit-description">Description</Label><Textarea {...field('description')} rows={4} /></div>
            <div className="space-y-1"><Label htmlFor="edit-keywords">Mots-clés, séparés par des virgules</Label><Input {...field('keywords')} /></div>
            <div className="space-y-1">
              <Label htmlFor="edit-file">Remplacer le PDF (facultatif)</Label>
              <Input id="edit-file" type="file" accept=".pdf,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
            <Button type="submit" className="w-full" disabled={saving || !form.title.trim()}>
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
