import { usePhrase } from '@/hooks/usePhrase';
import { Chiffre, Raccourci, SectionTableau } from '@/components/tableau/Tuiles';
import { useMemberNames } from '@/hooks/useMemberNames';
import { salutation } from '@/lib/salutation';
import { PageBand } from '@/components/PageBand';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useFavorites } from '@/hooks/useFavorites';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FavoriteButton } from '@/components/FavoriteButton';
import { PdfPreview } from '@/components/PdfPreview';
import { SocialShare } from '@/components/SocialShare';
import { AuthorDocumentActions } from '@/components/AuthorDocumentActions';
import { DocumentStatusBadge } from '@/components/DocumentStatusBadge';
import { ClickableTag } from '@/components/ClickableTag';
import { 
  FileText, MessageSquare, Star, Eye, Download, Heart, 
  TrendingUp, Loader2, Calendar, Book, HandHeart, Scale, Upload
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Database } from '@/integrations/supabase/types';

type Document = Database['public']['Tables']['documents']['Row'];
type Conversation = Database['public']['Tables']['conversations']['Row'];

interface Stats {
  totalDocuments: number;
  totalViews: number;
  totalDownloads: number;
  averageRating: number;
  totalConversations: number;
  totalLikes: number;
  totalReplies: number;
  totalThanks: number;
}

export default function Dashboard() {
  const intro = usePhrase('dashboard');
  const { user, loading: authLoading } = useAuth();
  const { favorites } = useFavorites();
  const navigate = useNavigate();
  const nameOf = useMemberNames(user ? [user.id] : []);
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [favoriteDocuments, setFavoriteDocuments] = useState<Document[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalDocuments: 0,
    totalViews: 0,
    totalDownloads: 0,
    averageRating: 0,
    totalConversations: 0,
    totalLikes: 0,
    totalReplies: 0,
    totalThanks: 0,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;
    fetchData();
    // Les chiffres bougent sans recharger la page.
    const timer = window.setInterval(() => { if (!document.hidden) fetchData(); }, 60_000);
    return () => window.clearInterval(timer);
  }, [user]);

  useEffect(() => {
    if (favorites.length > 0) {
      fetchFavoriteDocuments();
    } else {
      setFavoriteDocuments([]);
    }
  }, [favorites]);

  const fetchData = async () => {
    if (!user) return;

    try {
      // Fetch user's documents
      const { data: docsData, error: docsError } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (docsError) throw docsError;
      setDocuments(docsData || []);

      // Fetch user's conversations
      const { data: convsData, error: convsError } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (convsError) throw convsError;
      setConversations(convsData || []);

      // Calculate stats
      const totalViews = docsData?.reduce((sum, doc) => sum + (doc.views_count || 0), 0) || 0;
      const totalDownloads = docsData?.reduce((sum, doc) => sum + (doc.downloads_count || 0), 0) || 0;
      // Un travail que personne n'a noté ne doit pas faire baisser la moyenne.
      const rated = (docsData ?? []).filter((doc) => doc.average_rating);
      const avgRating = rated.length ? rated.reduce((sum, doc) => sum + doc.average_rating!, 0) / rated.length : 0;
      const totalLikes = convsData?.reduce((sum, conv) => sum + (conv.likes_count || 0), 0) || 0;
      const totalReplies = convsData?.reduce((sum, conv) => sum + (conv.replies_count || 0), 0) || 0;

      setStats({
        totalDocuments: docsData?.length || 0,
        totalViews,
        totalDownloads,
        averageRating: avgRating,
        totalConversations: convsData?.length || 0,
        totalLikes,
        totalReplies,
        totalThanks: docsData?.reduce((sum, doc) => sum + (doc.thanks_count ?? 0), 0) || 0,
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFavoriteDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .in('id', favorites);

      if (error) throw error;
      setFavoriteDocuments(data || []);
    } catch (error) {
      console.error('Error fetching favorite documents:', error);
    }
  };

  const openConversation = (id: string) => navigate(`/?tab=conversations&conversation=${id}`);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-page">
        <Header />
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-academic-blue" />
        </div>
      </div>
    );
  }

  if (!user) return null;
  const waiting = documents.filter((doc) => doc.status === 'pending').length;

  return (
    <div className="min-h-screen bg-page">
      <Header />
      
      <PageBand title={`${salutation()} ${nameOf(user.id)}`} width="max-w-6xl">
        <p>{intro}</p>
      </PageBand>
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-10 space-y-10">
            <SectionTableau title="Où voulez-vous aller ?">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Raccourci to="/?tab=submit" icon={Upload} title="Déposer" text="Ajouter un travail" couleur="#1e3a8a" />
                <Raccourci to="/?tab=library" icon={Book} title="Bibliothèque" text="Lire les travaux des autres" couleur="#065f46" />
                <Raccourci to="/?tab=conversations" icon={MessageSquare} title="Conversations" text="Débattre et demander conseil" couleur="#4c1d95" />
                <Raccourci to="/?tab=trial" icon={Scale} title="Le procès" text="Choisir votre camp" couleur="#115e59" />
              </div>
            </SectionTableau>

            <SectionTableau title="Vos travaux en chiffres">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Chiffre label="Travaux déposés" value={stats.totalDocuments} icon={FileText} couleur="#1e3a8a" hint={waiting ? `${waiting} en attente de validation` : undefined} />
                <Chiffre label="Vues" value={stats.totalViews} icon={Eye} couleur="#065f46" />
                <Chiffre label="Téléchargements" value={stats.totalDownloads} icon={Download} couleur="#9a3412" />
                <Chiffre label="Note moyenne" value={stats.averageRating} decimals={1} icon={Star} couleur="#9f1239" hint={stats.averageRating ? 'sur 5' : 'pas encore noté'} />
                <Chiffre label="Mercis reçus" value={stats.totalThanks} icon={HandHeart} couleur="#115e59" />
                <Chiffre label="Conversations ouvertes" value={stats.totalConversations} icon={MessageSquare} couleur="#4c1d95" />
                <Chiffre label="Réponses reçues" value={stats.totalReplies} icon={TrendingUp} couleur="#1e3a8a" />
                <Chiffre label="J'aime reçus" value={stats.totalLikes} icon={Heart} couleur="#9f1239" />
              </div>
            </SectionTableau>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="documents" className="space-y-6">
            <TabsList className="grid h-auto w-full grid-cols-1 sm:grid-cols-3">
              <TabsTrigger value="documents">Mes Documents</TabsTrigger>
              <TabsTrigger value="favorites">
                <Heart className="h-4 w-4 mr-2" />
                Favoris ({favoriteDocuments.length})
              </TabsTrigger>
              <TabsTrigger value="conversations">Mes Conversations</TabsTrigger>
            </TabsList>

            <TabsContent value="documents" className="space-y-4">
              {documents.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Vous n'avez pas encore soumis de documents</p>
                    <Button className="mt-4" onClick={() => navigate('/?tab=submit')}>
                      Déposer un travail
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                documents.map((doc) => (
                  <Card key={doc.id}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="text-lg flex flex-wrap items-center gap-2">{doc.title}<DocumentStatusBadge status={doc.status} /></CardTitle>
                          <CardDescription className="flex items-center gap-2 mt-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(doc.created_at), 'dd MMMM yyyy', { locale: fr })}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          <FavoriteButton documentId={doc.id} variant="icon" />
                          <SocialShare path={`/document/${doc.id}`} title={doc.title} description={doc.description || ''} />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {doc.status === 'rejected' && doc.review_note && (
                        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">
                          Motif du refus : {doc.review_note}
                        </p>
                      )}
                      {doc.description && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {doc.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 mb-4">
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
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500" />
                            {(doc.average_rating || 0).toFixed(1)} ({doc.ratings_count || 0})
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="h-4 w-4" />
                            {doc.views_count || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <Download className="h-4 w-4" />
                            {doc.downloads_count || 0}
                          </span>
                        </div>
                        {doc.file_url && (
                          <PdfPreview fileUrl={doc.file_url} title={doc.title} />
                        )}
                      </div>
                      <div className="mt-4 border-t pt-4">
                        <AuthorDocumentActions document={doc} onChanged={fetchData} />
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="favorites" className="space-y-4">
              {favoriteDocuments.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center text-muted-foreground">
                    <Heart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Vous n'avez pas encore de favoris</p>
                    <Button className="mt-4" onClick={() => navigate('/')}>
                      Découvrir des documents
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                favoriteDocuments.map((doc) => (
                  <Card key={doc.id}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{doc.title}</CardTitle>
                          <CardDescription className="flex items-center gap-2 mt-1">
                            {doc.institution && (
                              <>
                                <Book className="h-3 w-3" />
                                {doc.institution}
                              </>
                            )}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                          <FavoriteButton documentId={doc.id} variant="icon" />
                          <SocialShare path={`/document/${doc.id}`} title={doc.title} description={doc.description || ''} />
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {doc.description && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {doc.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 mb-4">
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
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500" />
                            {(doc.average_rating || 0).toFixed(1)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="h-4 w-4" />
                            {doc.views_count || 0}
                          </span>
                        </div>
                        {doc.file_url && (
                          <PdfPreview fileUrl={doc.file_url} title={doc.title} />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="conversations" className="space-y-4">
              {conversations.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Vous n'avez pas encore créé de conversations</p>
                    <Button className="mt-4" onClick={() => navigate('/?tab=conversations')}>
                      Créer une conversation
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                conversations.map((conv) => (
                  <Card key={conv.id}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{conv.title}</CardTitle>
                          <CardDescription className="flex items-center gap-2 mt-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(conv.created_at), 'dd MMMM yyyy', { locale: fr })}
                          </CardDescription>
                        </div>
                        <SocialShare path={`/?tab=conversations&conversation=${conv.id}`} title={conv.title} description={conv.description || ''} />
                      </div>
                    </CardHeader>
                    <CardContent>
                      {conv.description && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {conv.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 mb-4">
                        {conv.category && (
                          <ClickableTag 
                            tag={conv.category} 
                            variant="domain" 
                            onClick={() => openConversation(conv.id)}
                          />
                        )}
                        {conv.tags?.slice(0, 3).map((tag) => (
                          <ClickableTag 
                            key={tag} 
                            tag={tag} 
                            onClick={() => openConversation(conv.id)}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Heart className="h-4 w-4 text-red-500" />
                          {conv.likes_count || 0} likes
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageSquare className="h-4 w-4" />
                          {conv.replies_count || 0} réponses
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
