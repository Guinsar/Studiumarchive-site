import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { WORK_TYPES, workTypeLabel } from '@/lib/workTypes';

interface WorkTypeSelectProps {
  documentId: string;
  title: string;
  /** `undefined` tant que la base ne connaît pas encore les types : rien ne s'affiche. */
  value: string | null | undefined;
  onChanged: (workType: string) => void;
}

/** Classer ou corriger le type d'un travail, réservé aux responsables. */
export const WorkTypeSelect = ({ documentId, title, value, onChanged }: WorkTypeSelectProps) => {
  const [saving, setSaving] = useState(false);
  if (value === undefined) return null;

  const save = async (workType: string) => {
    setSaving(true);
    const { error } = await supabase.rpc('set_document_work_type', { _document_id: documentId, _work_type: workType });
    setSaving(false);
    if (error) {
      toast({ title: 'Type non enregistré', description: error.message, variant: 'destructive' });
      return;
    }
    onChanged(workType);
    toast({ title: 'Type enregistré', description: workTypeLabel(workType) });
  };

  return (
    <select
      aria-label={`Type du travail : ${title}`}
      value={value ?? ''}
      disabled={saving}
      onChange={(e) => save(e.target.value)}
      className={`h-9 max-w-full rounded-md border px-2 text-sm ${value ? 'bg-background' : 'border-amber-500 bg-amber-50 text-amber-900'}`}
    >
      {!value && <option value="" disabled>Type à préciser</option>}
      {WORK_TYPES.map((type) => <option key={type} value={type}>{workTypeLabel(type)}</option>)}
    </select>
  );
};
