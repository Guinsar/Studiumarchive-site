import { usePhrase } from '@/hooks/usePhrase';
import { AuthorLink } from '@/components/AuthorLink';
import { useMemberNames } from '@/hooks/useMemberNames';
import { isPublished } from '@/lib/documentStatus';
import { WORK_TYPES, workTypeLabel } from '@/lib/workTypes';
import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Star, Download, Eye, Calendar, User, Book, MessageSquare, ShieldCheck, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useUserRole } from '@/hooks/useUserRole';
import { Constants, type Database } from '@/integrations/supabase/types';
import { DocumentRating } from './DocumentRating';
import { DocumentComments } from './DocumentComments';
import { FavoriteButton } from './FavoriteButton';
import { PdfPreview } from './PdfPreview';
import { SocialShare } from './SocialShare';
import { ClickableTag } from './ClickableTag';
import AdminDocumentForm from './AdminDocumentForm';
import { VerifiedBadge } from './VerifiedBadge';
import { AddToCollection } from './AddToCollection';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { downloadDocument } from '@/lib/documentFiles';

type Document = Database['public']['Tables']['documents']['Row'];

export const DocumentLibrary = () => {
  const intro = usePhrase('library');
  const emptyTitle = usePhrase('libraryEmpty');
  const [searchParams, setSearchParams] = useSearchParams();
  const [sortBy, setSortBy] = useState('recent');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { isAdmin } = useUserRole();
  const { isApproved, loading: membershipLoading } = useMembershipStatus();
  
  const searchQuery = searchParams.get('search') || '';
  const selectedDomain = searchParams.get('domaine') || 'all';
  const selectedLevel = searchParams.get('niveau') || 'all';
  const selectedType = searchParams.get('type') || 'all';
  const hasFilters = !!searchQuery || selectedType !== 'all' || selectedDomain !== 'all' || selectedLevel !== 'all';

  const setFilter = (name: string, value: string) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value === 'all') next.delete(name);
      else next.set(name, value);
      return next;
    });
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments((data || []).filter(isPublished));
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les documents",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredDocuments = documents.filter(doc => {
    const domainMatch = selectedDomain === 'all' || doc.domain === selectedDomain;
    const levelMatch = selectedLevel === 'all' || doc.level === selectedLevel;
    const searchMatch = !searchQuery || 
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.keywords?.some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));
    const typeMatch = selectedType === 'all' || doc.work_type === selectedType;
    return typeMatch && domainMatch && levelMatch && searchMatch;
  });

  const sortedDocuments = [...filteredDocuments].sort((a, b) => {
    switch (sortBy) {
      case 'rating':
        return (b.average_rating || 0) - (a.average_rating || 0);
      case 'downloads':
        return (b.downloads_count || 0) - (a.downloads_count || 0);
      case 'title':
        return a.title.localeCompare(b.title);
      default:
        return (b.year || 0) - (a.year || 0);
    }
  });


  const nameOf = useMemberNames(documents.map((doc) => doc.user_id));
  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-academic-slate">Chargement des documents...</p>
      </div>
    );
  }

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating 
                ? 'text-academic-gold fill-current' 
                : 'text-slate-300'
            }`}
          />
        ))}
        <span className="text-sm text-academic-slate ml-1">({rating})</span>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      {!membershipLoading && !isApproved && (
        <div className="mb-6 rounded-lg border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 mt-0.5 shrink-0 text-academic-blue" />
            <div>
              <h3 className="font-semibold text-foreground">Votre compte est en attente de validation</h3>
              <p className="text-sm text-muted-foreground">
                Vous pouvez consulter vos propres travaux. Un administrateur doit valider votre compte pour accéder
                aux documents, commentaires et conversations des autres membres.
              </p>
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="mb-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-semibold text-foreground">Mode Administrateur</h3>
              <p className="text-sm text-muted-foreground">Vous pouvez ajouter des documents officiels directement.</p>
            </div>
            <AdminDocumentForm onDocumentAdded={fetchDocuments} />
          </div>
        </div>
      )}
      
      <p className="mb-6 font-display text-xl text-academic-navy">{intro}</p>

      <div className="grid gap-4 mb-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Select value={selectedType} onValueChange={(value) => setFilter('type', value)}>
            <SelectTrigger aria-label="Type de travail" className="border-slate-300">
              <SelectValue placeholder="Filtrer par type" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="all">Tous les types</SelectItem>
              {WORK_TYPES.map((type) => (
                <SelectItem key={type} value={type}>{workTypeLabel(type)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Select value={selectedDomain} onValueChange={(value) => setFilter('domaine', value)}>
            <SelectTrigger className="border-slate-300">
              <SelectValue placeholder="Filtrer par domaine" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="all">Tous les domaines</SelectItem>
              {Constants.public.Enums.domain_type.map((domain) => (
                <SelectItem key={domain} value={domain}>{domain}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Select value={selectedLevel} onValueChange={(value) => setFilter('niveau', value)}>
            <SelectTrigger className="border-slate-300">
              <SelectValue placeholder="Filtrer par niveau" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="all">Tous les niveaux</SelectItem>
              <SelectItem value="Licence 1">Licence 1</SelectItem>
              <SelectItem value="Licence 2">Licence 2</SelectItem>
              <SelectItem value="Licence 3">Licence 3</SelectItem>
              <SelectItem value="Master">Master</SelectItem>
              <SelectItem value="Doctorat">Doctorat</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="border-slate-300">
              <SelectValue placeholder="Trier par" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="recent">Plus récents</SelectItem>
              <SelectItem value="rating">Mieux notés</SelectItem>
              <SelectItem value="downloads">Plus téléchargés</SelectItem>
              <SelectItem value="title">Ordre alphabétique</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {hasFilters && (
        <div className="flex flex-wrap items-center gap-3 mb-6 text-sm text-academic-slate">
          <span>
            {sortedDocuments.length} résultat{sortedDocuments.length > 1 ? 's' : ''}
            {searchQuery && ` pour « ${searchQuery} »`}
            {selectedType !== 'all' && ` · ${workTypeLabel(selectedType)}`}
            {selectedDomain !== 'all' && ` · ${selectedDomain}`}
            {selectedLevel !== 'all' && ` · ${selectedLevel}`}
          </span>
          <Button variant="outline" size="sm" onClick={() => setSearchParams({ tab: 'library' })}>
            <X className="h-4 w-4 mr-1" /> Effacer les filtres
          </Button>
        </div>
      )}

      <div className="grid gap-6">
        {sortedDocuments.map((doc) => (
          <Card key={doc.id} className="min-w-0 border-0 bg-white">
            <CardHeader className="pb-4">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between">
                    <CardTitle className="text-xl text-academic-navy mb-2 hover:text-academic-blue transition-colors">
                      <Link to={`/document/${doc.id}`}>{doc.title}</Link>
                      {doc.is_verified && <VerifiedBadge className="ml-2 align-middle" />}
                    </CardTitle>
                    <div className="flex items-center gap-2 mb-3 sm:ml-4 sm:mb-0">
                      <FavoriteButton documentId={doc.id} variant="icon" />
                      <AddToCollection documentId={doc.id} variant="icon" />
                      <SocialShare path={`/document/${doc.id}`} title={doc.title} description={doc.description || ''} />
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-academic-slate mb-3">
                    <AuthorLink id={doc.user_id} name={nameOf(doc.user_id)} />
                    {doc.institution && (
                      <div className="flex items-center gap-1">
                        <Book className="h-4 w-4" />
                        {doc.institution}
                      </div>
                    )}
                    {doc.year && (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {doc.year}
                      </div>
                    )}
                  </div>

                  {doc.description && (
                    <p className="text-academic-slate mb-4 line-clamp-2">
                      {doc.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 mb-4">
                    {doc.work_type && <ClickableTag tag={doc.work_type} variant="type" />}
                    <ClickableTag 
                      tag={doc.domain} 
                      variant="domain" 
                    />
                    <ClickableTag 
                      tag={doc.level} 
                      variant="level" 
                    />
                    {doc.keywords?.slice(0, 3).map((keyword) => (
                      <ClickableTag 
                        key={keyword} 
                        tag={keyword} 
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-3">
                  {renderStars(doc.average_rating || 0)}
                  
                  <div className="flex items-center gap-4 text-sm text-academic-slate">
                    <div className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      {doc.views_count || 0}
                    </div>
                    <div className="flex items-center gap-1">
                      <Download className="h-4 w-4" />
                      {doc.downloads_count || 0}
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="pt-0 space-y-4">
              <DocumentRating
                documentId={doc.id}
                averageRating={doc.average_rating || 0}
                ratingsCount={doc.ratings_count || 0}
              />
              
              <div className="flex flex-col sm:flex-row gap-3">
                {doc.file_url && (
                  <>
                    <PdfPreview 
                      fileUrl={doc.file_url} 
                      title={doc.title}
                      trigger={
                        <Button className="bg-academic-blue hover:bg-blue-700 text-white flex-1">
                          <Eye className="h-4 w-4 mr-2" />
                          Prévisualiser
                        </Button>
                      }
                    />
                    <Button 
                      onClick={async () => {
                        try {
                          await downloadDocument(doc);
                        } catch {
                          toast({ title: 'Erreur', description: 'Impossible de télécharger ce document.', variant: 'destructive' });
                        }
                      }}
                      variant="outline" 
                      className="border-[#c2410c] text-[#c2410c] hover:bg-[#c2410c]/10 dark:border-orange-400 dark:text-orange-400 flex-1"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Télécharger
                    </Button>
                  </>
                )}
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="border-indigo-600 text-indigo-600 hover:bg-indigo-50">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Commenter
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>{doc.title}</DialogTitle>
                    </DialogHeader>
                    <DocumentComments documentId={doc.id} />
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {sortedDocuments.length === 0 && (
        <div className="text-center py-12">
          <Book className="h-16 w-16 text-academic-slate mx-auto mb-4" />
          <h3 className="text-xl text-academic-navy mb-2">{emptyTitle}</h3>
          <p className="text-academic-slate">
            {!isApproved && !hasFilters ? 'Vous n’avez pas encore déposé de document.' : 'Essayez un autre filtre, ou soyez le premier à déposer un travail sur ce sujet.'}
          </p>
        </div>
      )}
    </div>
  );
};
