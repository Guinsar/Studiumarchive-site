import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Upload, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Constants } from '@/integrations/supabase/types';
import { SubjectFields } from '@/components/SubjectFields';
import { useSubjectsReady } from '@/hooks/useSubjectsReady';
import { EMPTY_SUBJECT, subjectColumns } from '@/lib/subjects';
import { WORK_TYPES, workTypeLabel } from '@/lib/workTypes';
import type { Database } from '@/integrations/supabase/types';

type DomainType = Database['public']['Enums']['domain_type'];
type LevelType = Database['public']['Enums']['level_type'];

interface AdminDocumentFormProps {
  onDocumentAdded: () => void;
}

const AdminDocumentForm = ({ onDocumentAdded }: AdminDocumentFormProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState(EMPTY_SUBJECT);
  const subjectsReady = useSubjectsReady();
  const [file, setFile] = useState<File | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    domain: '' as DomainType | '',
    level: '' as LevelType | '',
    workType: '',
    institution: '',
    year: new Date().getFullYear().toString(),
    keywords: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !formData.domain || !formData.level) return;

    setLoading(true);
    try {
      let fileUrl = null;

      // Upload file if provided
      if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        fileUrl = fileName;
      }

      // Insert document
      const record = {
        title: formData.title,
        description: formData.description,
        domain: formData.domain as DomainType,
        level: formData.level as LevelType,
        institution: formData.institution || null,
        year: parseInt(formData.year) || null,
        keywords: formData.keywords ? formData.keywords.split(',').map(k => k.trim()) : null,
        file_url: fileUrl,
        user_id: user.id,
        ...(subjectsReady ? subjectColumns(subject, formData.workType) : {}),
      };
      let { error } = await supabase.from('documents').insert({ ...record, work_type: formData.workType || null });
      // Base pas encore mise à jour : l'ajout passe quand même, sans le type.
      if (error?.code === 'PGRST204' && error.message.includes('work_type')) {
        ({ error } = await supabase.from('documents').insert(record));
      }

      if (error) throw error;

      toast({
        title: "Document ajouté",
        description: "Le document officiel a été ajouté avec succès.",
      });

      setFormData({
        title: '',
        description: '',
        domain: '',
        level: '',
        workType: '',
        institution: '',
        year: new Date().getFullYear().toString(),
        keywords: '',
      });
      setSubject(EMPTY_SUBJECT);
      setFile(null);
      setOpen(false);
      onDocumentAdded();
    } catch (error) {
      console.error('Error adding document:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le document.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Shield className="h-4 w-4" />
          <Plus className="h-4 w-4" />
          Ajouter un document officiel
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Ajouter un document officiel
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Titre *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Titre du document"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Description du document"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="official-type">Type de travail</Label>
            <Select value={formData.workType} onValueChange={(value) => setFormData(prev => ({ ...prev, workType: value }))}>
              <SelectTrigger id="official-type">
                <SelectValue placeholder="À préciser" />
              </SelectTrigger>
              <SelectContent>
                {WORK_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{workTypeLabel(type)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Domaine *</Label>
              <Select
                value={formData.domain}
                onValueChange={(value: DomainType) => setFormData(prev => ({ ...prev, domain: value }))}
              >
                <SelectTrigger aria-label="Domaine">
                  <SelectValue placeholder="Sélectionner un domaine" />
                </SelectTrigger>
                <SelectContent>
                  {Constants.public.Enums.domain_type.map((domain) => (
                    <SelectItem key={domain} value={domain}>
                      {domain}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Niveau *</Label>
              <Select
                value={formData.level}
                onValueChange={(value: LevelType) => setFormData(prev => ({ ...prev, level: value }))}
              >
                <SelectTrigger aria-label="Niveau">
                  <SelectValue placeholder="Sélectionner un niveau" />
                </SelectTrigger>
                <SelectContent>
                  {Constants.public.Enums.level_type.map((level) => (
                    <SelectItem key={level} value={level}>
                      {level}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="institution">Institution</Label>
              <Input
                id="institution"
                value={formData.institution}
                onChange={(e) => setFormData(prev => ({ ...prev, institution: e.target.value }))}
                placeholder="Nom de l'institution"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="year">Année</Label>
              <Input
                id="year"
                type="number"
                value={formData.year}
                onChange={(e) => setFormData(prev => ({ ...prev, year: e.target.value }))}
                min="1900"
                max="2100"
              />
            </div>
          </div>

          {subjectsReady && (
            <SubjectFields
              idPrefix="official"
              value={subject}
              onChange={setSubject}
              workType={formData.workType}
              domain={formData.domain}
            />
          )}

          <div className="space-y-2">
            <Label htmlFor="keywords">Mots-clés (séparés par des virgules)</Label>
            <Input
              id="keywords"
              value={formData.keywords}
              onChange={(e) => setFormData(prev => ({ ...prev, keywords: e.target.value }))}
              placeholder="droit, civil, contrats..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="file">Fichier PDF</Label>
            <div className="flex items-center gap-2">
              <Input
                id="file"
                type="file"
                accept=".pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="flex-1"
              />
              {file && (
                <span className="text-sm text-muted-foreground">
                  {file.name}
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading || !formData.title || !formData.domain || !formData.level}>
              {loading ? (
                <>Ajout en cours...</>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Ajouter le document
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminDocumentForm;
