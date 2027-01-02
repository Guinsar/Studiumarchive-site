import { DepotReussi } from '@/components/DepotReussi';
import { usePhrase } from '@/hooks/usePhrase';

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { SubjectFields } from '@/components/SubjectFields';
import { useSubjectsReady } from '@/hooks/useSubjectsReady';
import { EMPTY_SUBJECT, subjectColumns } from '@/lib/subjects';
import { WORK_TYPES, workTypeLabel } from '@/lib/workTypes';
import { describeSubmissionError, preparePdf } from '@/lib/submission';
import type { Database } from '@/integrations/supabase/types';

type DomainType = Database['public']['Enums']['domain_type'];
type LevelType = Database['public']['Enums']['level_type'];

export const SubmissionForm = () => {
  const intro = usePhrase('submit');
  const successTitle = usePhrase('submitted');
  const [formData, setFormData] = useState({
    title: '',
    institution: '',
    year: '',
    domain: '' as DomainType | '',
    level: '' as LevelType | '',
    workType: '',
    description: '',
    keywords: '',
    file: null as File | null
  });
  const [subject, setSubject] = useState(EMPTY_SUBJECT);
  const subjectsReady = useSubjectsReady();
  const [deposited, setDeposited] = useState<{ title: string; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmsAuthorship, setConfirmsAuthorship] = useState(false);

  const { toast } = useToast();
  const { user } = useAuth();
  const { isStaff } = useMembershipStatus();

  // Dépôt en réponse à une demande de la rubrique « Je cherche… »
  const [searchParams, setSearchParams] = useSearchParams();
  const requestId = searchParams.get('demande');
  const { data: request } = useQuery({
    queryKey: ['request', requestId],
    enabled: !!requestId && !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_requests')
        .select('id, title, details')
        .eq('id', requestId!)
        .eq('status', 'open')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: "Authentification requise",
        description: "Vous devez être connecté pour déposer un travail.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.domain || !formData.level || !formData.workType) {
      toast({
        title: "Informations manquantes",
        description: "Sélectionnez un type de travail, un domaine et un niveau d'études.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.file) {
      toast({
        title: "Fichier requis",
        description: "Veuillez sélectionner un fichier à uploader.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload file to Supabase Storage
      const fileName = `${user.id}/${Date.now()}.pdf`;
      
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, formData.file, {
          cacheControl: '3600',
          contentType: 'application/pdf',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const keywordsArray = formData.keywords
        .split(',')
        .map(k => k.trim())
        .filter(k => k.length > 0);

      // Insert document record
      const record = {
        title: formData.title,
        institution: formData.institution || null,
        year: formData.year ? parseInt(formData.year) : null,
        domain: formData.domain as DomainType,
        level: formData.level as LevelType,
        description: formData.description || null,
        keywords: keywordsArray,
        user_id: user.id,
        file_url: fileName,
        ...(request ? { request_id: request.id } : {}),
        ...(subjectsReady ? subjectColumns(subject, formData.workType) : {}),
      };
      let { error } = await supabase.from('documents').insert({ ...record, work_type: formData.workType });
      // Base pas encore mise à jour : le dépôt passe quand même, sans le type.
      if (error?.code === 'PGRST204' && error.message.includes('work_type')) {
        ({ error } = await supabase.from('documents').insert(record));
      }

      if (error) {
        // Ne pas laisser dans le stockage un fichier sans fiche.
        await supabase.storage.from('documents').remove([fileName]);
        throw error;
      }

      const message = isStaff
        ? "Il est en ligne dans la bibliothèque."
        : request
          ? "Après validation, il sera publié et la personne qui le cherchait sera prévenue."
          : "Il sera visible après validation. Suivez-le dans votre tableau de bord.";
      toast({ title: successTitle, reaction: 'depot' });
      setDeposited({ title: formData.title, message });

      if (requestId) setSearchParams({ tab: 'submit' });

      // Reset form
      setConfirmsAuthorship(false);
      setSubject(EMPTY_SUBJECT);
      setFormData({
        title: '',
        institution: '',
        year: '',
        domain: '',
        level: '',
        workType: '',
        description: '',
        keywords: '',
        file: null
      });
    } catch (error) {
      console.error('Error submitting document:', error);
      toast({
        title: "Erreur",
        description: describeSubmissionError(error),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectFile = async (selected: File) => {
    try {
      const file = await preparePdf(selected);
      setFormData((previous) => ({ ...previous, file }));
    } catch (error) {
      console.error('Error reading selected file:', error);
      toast({
        title: "Fichier refusé",
        description: describeSubmissionError(error),
        variant: "destructive",
      });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file) await selectFile(file);
    // Permet de choisir de nouveau le même fichier.
    input.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) selectFile(file);
  };

  const domains: DomainType[] = [
    'Sciences Humaines',
    'Sciences Exactes',
    'Médecine',
    'Droit',
    'Économie',
    'Informatique',
    'Ingénierie',
    'Arts et Lettres',
    'Sciences Sociales'
  ];

  const levels: LevelType[] = [
    'Licence 1',
    'Licence 2',
    'Licence 3',
    'Master',
    'Doctorat'
  ];

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      {request && (
        <div className="mb-6 forme-cadre bg-[#ffc93c] p-6 text-[#1e2a5e]">
          <p className="font-semibold">Vous répondez à cette demande</p>
          <p className="mt-1 break-words font-display text-2xl font-bold">{request.title}</p>
          {request.details && <p className="mt-2 whitespace-pre-wrap break-words">{request.details}</p>}
        </div>
      )}
      {deposited && <DepotReussi {...deposited} onClose={() => setDeposited(null)} />}
      <Card className="border-0 bg-white">
        <CardHeader className="text-center pb-8">
          <CardTitle className="text-3xl font-bold text-academic-navy flex items-center justify-center gap-3">
            <FileText className="h-8 w-8 text-academic-gold" />
            Déposer un travail
          </CardTitle>
          <p className="pt-2 text-academic-slate">{intro}</p>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-academic-navy font-medium">
                  Titre du travail *
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Titre complet de votre travail"
                  required
                  className="border-slate-300 focus:border-academic-blue"
                />
              </div>


              <div className="space-y-2">
                <Label htmlFor="institution" className="text-academic-navy font-medium">
                  Établissement *
                </Label>
                <Input
                  id="institution"
                  value={formData.institution}
                  onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                  placeholder="Université ou école"
                  required
                  className="border-slate-300 focus:border-academic-blue"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="year" className="text-academic-navy font-medium">
                  Année de publication *
                </Label>
                <Input
                  id="year"
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                  placeholder="2024"
                  min="1990"
                  max="2030"
                  required
                  className="border-slate-300 focus:border-academic-blue"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="work-type" className="text-academic-navy font-medium">
                  Type de travail *
                </Label>
                <Select value={formData.workType} onValueChange={(value) => setFormData({ ...formData, workType: value })}>
                  <SelectTrigger id="work-type" className="border-slate-300 focus:border-academic-blue">
                    <SelectValue placeholder="Dissertation, exposé, mémoire…" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {WORK_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>{workTypeLabel(type)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="domain" className="text-academic-navy font-medium">
                  Domaine d'étude *
                </Label>
                <Select value={formData.domain} onValueChange={(value) => setFormData({ ...formData, domain: value as DomainType })}>
                  <SelectTrigger aria-label="Domaine d'étude" className="border-slate-300 focus:border-academic-blue">
                    <SelectValue placeholder="Sélectionnez votre domaine" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {domains.map((domain) => (
                      <SelectItem key={domain} value={domain}>
                        {domain}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="level" className="text-academic-navy font-medium">
                  Niveau d'études *
                </Label>
                <Select value={formData.level} onValueChange={(value) => setFormData({ ...formData, level: value as LevelType })}>
                  <SelectTrigger aria-label="Niveau d'études" className="border-slate-300 focus:border-academic-blue">
                    <SelectValue placeholder="Sélectionnez votre niveau" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {levels.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {subjectsReady && formData.workType && (
                <div className="md:col-span-2">
                  <SubjectFields
                    idPrefix="subject"
                    value={subject}
                    onChange={setSubject}
                    workType={formData.workType}
                    domain={formData.domain}
                    required
                  />
                </div>
              )}

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="description" className="text-academic-navy font-medium">
                  Description / Résumé
                </Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Résumé ou description du contenu du travail"
                  rows={4}
                  className="border-slate-300 focus:border-academic-blue"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="keywords" className="text-academic-navy font-medium">
                  Mots-clés
                </Label>
                <Input
                  id="keywords"
                  value={formData.keywords}
                  onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                  placeholder="Mots-clés séparés par des virgules"
                  className="border-slate-300 focus:border-academic-blue"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <span className="text-sm text-academic-navy font-medium">Fichier du travail *</span>
                <label
                  htmlFor="file"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  className="block cursor-pointer border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-academic-blue focus-within:border-academic-blue transition-colors"
                >
                  <Upload className="h-12 w-12 text-academic-slate mx-auto mb-4" />
                  <input
                    id="file"
                    type="file"
                    onChange={handleFileChange}
                    accept=".pdf,application/pdf"
                    className="sr-only"
                  />
                  <span className="text-academic-blue font-medium">
                    Cliquez ici ou glissez votre fichier PDF
                  </span>
                  <span className="block text-sm text-academic-slate mt-2">PDF uniquement, 20 Mo maximum</span>
                  {formData.file && (
                    <span className="block text-sm text-academic-blue mt-2 font-medium break-all">
                      Fichier sélectionné : {formData.file.name}
                    </span>
                  )}
                </label>
              </div>
            </div>

            <label className="flex items-start gap-3 forme-fiche bg-[#fff3cf] p-4 text-[#1e2a5e]">
              <input
                type="checkbox"
                checked={confirmsAuthorship}
                onChange={(e) => setConfirmsAuthorship(e.target.checked)}
                required
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#1e3a8a]"
              />
              <span>
                Je suis l'auteur de ce travail, ou j'ai l'accord de tous ses coauteurs, et j'accepte sa publication selon les{' '}
                <Link to="/regles" target="_blank" className="font-medium underline">règles du site</Link>.
              </span>
            </label>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="px-8 py-3 text-lg font-medium disabled:opacity-50"
              >
                {isSubmitting ? 'Dépôt en cours...' : 'Déposer le travail'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
