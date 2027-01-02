import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface NewConversationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: string[];
  onCreated: (id: string) => void;
}

const EMPTY = { title: '', description: '', category: '', tags: '' };

export const NewConversationDialog = ({ open, onOpenChange, categories, onCreated }: NewConversationDialogProps) => {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !form.title.trim()) return;

    setSaving(true);
    const { data, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category || null,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      })
      .select('id')
      .single();
    setSaving(false);

    if (error) {
      console.error('Error creating conversation:', error);
      toast({ title: 'Erreur', description: 'Impossible de créer ce sujet.', variant: 'destructive' });
      return;
    }

    setForm(EMPTY);
    onOpenChange(false);
    onCreated(data.id);
    toast({ title: 'Sujet créé', reaction: 'commentaire' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouveau sujet</DialogTitle>
          <DialogDescription>Votre sujet sera visible par les membres validés.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="conversation-title">Titre *</Label>
            <Input
              id="conversation-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={200}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conversation-description">Description</Label>
            <Textarea
              id="conversation-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={4}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conversation-category">Catégorie</Label>
            <select
              id="conversation-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 border rounded-md bg-background"
            >
              <option value="">Sans catégorie</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="conversation-tags">Tags</Label>
            <Input
              id="conversation-tags"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="Séparés par des virgules"
            />
          </div>
          <Button type="submit" className="w-full" disabled={saving || !form.title.trim()}>
            {saving ? 'Création...' : 'Créer le sujet'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
