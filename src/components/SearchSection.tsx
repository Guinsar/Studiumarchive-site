import { Link } from 'react-router-dom';
import { AuthorLink } from '@/components/AuthorLink';
import { useMemberNames } from '@/hooks/useMemberNames';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Search, Filter, Star, Download, Eye, Calendar, Book, MessageSquare } from 'lucide-react';
import { useSearch } from '@/hooks/useSearch';
import { DocumentRating } from './DocumentRating';
import { DocumentComments } from './DocumentComments';
import { FavoriteButton } from './FavoriteButton';
import { PdfPreview } from './PdfPreview';
import { SocialShare } from './SocialShare';
import { ClickableTag } from './ClickableTag';
import { useSubjectsReady } from '@/hooks/useSubjectsReady';
import { LAW_COURSES } from '@/lib/subjects';
import { downloadDocument } from '@/lib/documentFiles';
import { toast } from '@/hooks/use-toast';

export const SearchSection = () => {
  const [searchFilters, setSearchFilters] = useState({
    query: '',
    author: '',
    institution: '',
    course: '',
    domain: '',
    level: '',
    yearFrom: '',
    yearTo: '',
    minRating: ''
  });

  const subjectsReady = useSubjectsReady();
  const { results, loading, searched, search, reset } = useSearch();

  const handleSearch = () => {
    search(searchFilters, subjectsReady);
  };

  const handleReset = () => {
    setSearchFilters({
      query: '',
      author: '',
      institution: '',
      course: '',
      domain: '',
      level: '',
      yearFrom: '',
      yearTo: '',
      minRating: ''
    });
    reset();
  };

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
        <span className="text-sm text-academic-slate ml-1">({rating.toFixed(1)})</span>
      </div>
    );
  };

  const domains = [
    'Tous les domaines',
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

  const levels = [
    'Tous les niveaux',
    'Licence 1',
    'Licence 2',
    'Licence 3',
    'Master',
    'Doctorat'
  ];

  const nameOf = useMemberNames(results.map((doc) => doc.user_id));

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
        <CardHeader className="text-center pb-8">
          <CardTitle className="text-3xl font-bold text-academic-navy flex items-center justify-center gap-3">
            <Search className="h-8 w-8 text-indigo-600" />
            Recherche avancée
          </CardTitle>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="query" className="text-academic-navy font-medium">
                Recherche générale
              </Label>
              <div className="relative">
                <Input
                  id="query"
                  value={searchFilters.query}
                  onChange={(e) => setSearchFilters({ ...searchFilters, query: e.target.value })}
                  placeholder="Titre, sujet, matière, mot-clé…"
                  className="border-slate-300 focus:border-indigo-600 pl-10"
                />
                <Search className="h-4 w-4 text-academic-slate absolute left-3 top-1/2 transform -translate-y-1/2" />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="author" className="text-academic-navy font-medium">
                  Auteur
                </Label>
                <Input
                  id="author"
                  value={searchFilters.author}
                  onChange={(e) => setSearchFilters({ ...searchFilters, author: e.target.value })}
                  placeholder="Nom de l'auteur"
                  className="border-slate-300 focus:border-indigo-600"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="institution" className="text-academic-navy font-medium">
                  Établissement
                </Label>
                <Input
                  id="institution"
                  value={searchFilters.institution}
                  onChange={(e) => setSearchFilters({ ...searchFilters, institution: e.target.value })}
                  placeholder="Université ou école"
                  className="border-slate-300 focus:border-indigo-600"
                />
              </div>

              {subjectsReady && (
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="course" className="text-academic-navy font-medium">
                    Matière
                  </Label>
                  <Input
                    id="course"
                    list="search-courses"
                    value={searchFilters.course}
                    onChange={(e) => setSearchFilters({ ...searchFilters, course: e.target.value })}
                    placeholder="Droit administratif, droit pénal…"
                    className="border-slate-300 focus:border-indigo-600"
                  />
                  <datalist id="search-courses">
                    {LAW_COURSES.map((course) => <option key={course} value={course} />)}
                  </datalist>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="domain" className="text-academic-navy font-medium">
                  Domaine d'étude
                </Label>
                <Select value={searchFilters.domain} onValueChange={(value) => setSearchFilters({ ...searchFilters, domain: value })}>
                  <SelectTrigger aria-label="Domaine d'étude" className="border-slate-300 focus:border-indigo-600">
                    <SelectValue placeholder="Sélectionnez un domaine" />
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
                  Niveau d'études
                </Label>
                <Select value={searchFilters.level} onValueChange={(value) => setSearchFilters({ ...searchFilters, level: value })}>
                  <SelectTrigger aria-label="Niveau d'études" className="border-slate-300 focus:border-indigo-600">
                    <SelectValue placeholder="Sélectionnez un niveau" />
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

              <div className="space-y-2">
                <Label htmlFor="yearFrom" className="text-academic-navy font-medium">
                  Année (de)
                </Label>
                <Input
                  id="yearFrom"
                  type="number"
                  value={searchFilters.yearFrom}
                  onChange={(e) => setSearchFilters({ ...searchFilters, yearFrom: e.target.value })}
                  placeholder="2020"
                  min="1990"
                  max="2030"
                  className="border-slate-300 focus:border-indigo-600"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="yearTo" className="text-academic-navy font-medium">
                  Année (à)
                </Label>
                <Input
                  id="yearTo"
                  type="number"
                  value={searchFilters.yearTo}
                  onChange={(e) => setSearchFilters({ ...searchFilters, yearTo: e.target.value })}
                  placeholder="2024"
                  min="1990"
                  max="2030"
                  className="border-slate-300 focus:border-indigo-600"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="minRating" className="text-academic-navy font-medium">
                  Note minimale
                </Label>
                <Select value={searchFilters.minRating} onValueChange={(value) => setSearchFilters({ ...searchFilters, minRating: value })}>
                  <SelectTrigger aria-label="Note minimale" className="border-slate-300 focus:border-indigo-600">
                    <SelectValue placeholder="Note minimale" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="5">5 étoiles</SelectItem>
                    <SelectItem value="4">4 étoiles et plus</SelectItem>
                    <SelectItem value="3">3 étoiles et plus</SelectItem>
                    <SelectItem value="2">2 étoiles et plus</SelectItem>
                    <SelectItem value="1">1 étoile et plus</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-6">
              <Button
                onClick={handleSearch}
                disabled={loading}
                className="px-8 py-3 text-lg font-medium flex-1"
              >
                <Search className="h-5 w-5 mr-2" />
                {loading ? 'Recherche...' : 'Rechercher'}
              </Button>
              
              <Button
                variant="outline"
                onClick={handleReset}
                disabled={loading}
                className="px-6 py-3"
              >
                <Filter className="h-5 w-5 mr-2" />
                Réinitialiser
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {searched && (
        <div className="mt-8 max-w-6xl mx-auto">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-academic-slate">Recherche en cours...</p>
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-6">
              <h2 className="text-2xl text-academic-navy">
                Résultats de recherche ({results.length})
              </h2>
              <div className="grid gap-6">
                {results.map((doc) => (
                  <Card key={doc.id} className="min-w-0 border-0 bg-white">
                    <CardHeader className="pb-4">
                      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between">
                            <CardTitle className="text-xl text-academic-navy mb-2 hover:text-academic-blue transition-colors">
                              <Link to={`/document/${doc.id}`}>{doc.title}</Link>
                            </CardTitle>
                            <div className="flex items-center gap-2 mb-3 sm:ml-4 sm:mb-0">
                              <FavoriteButton documentId={doc.id} variant="icon" />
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

                          {doc.assignment && (
                            <p className="mb-3 line-clamp-2 break-words text-academic-navy">
                              <span className="font-semibold">Sujet : </span>{doc.assignment}
                            </p>
                          )}
                          {doc.description && (
                            <p className="text-academic-slate mb-4 line-clamp-2">
                              {doc.description}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-2 mb-4">
                            {doc.course && <ClickableTag tag={doc.course} variant="course" />}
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
                                <Button className="flex-1">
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
                              className="flex-1"
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Télécharger
                            </Button>
                          </>
                        )}
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline">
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
            </div>
          ) : (
            <div className="text-center py-12">
              <Book className="h-16 w-16 text-academic-slate mx-auto mb-4" />
              <h3 className="text-xl text-academic-navy mb-2">Aucun document trouvé</h3>
              <p className="text-academic-slate">Essayez de modifier vos critères de recherche.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
