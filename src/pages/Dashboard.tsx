import { usePhrase } from '@/hooks/usePhrase';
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
  TrendingUp, Users, Loader2, Calendar, Book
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
}

export default function Dashboard() {
  const intro = usePhrase('dashboard');
  const { user, loading: authLoading } = useAuth();
  const { favorites } = useFavorites();
  const navigate = useNavigate();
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
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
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
      const avgRating = docsData?.length 
        ? docsData.reduce((sum, doc) => sum + (doc.average_rating || 0), 0) / docsData.length 
        : 0;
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

  return (
    <div className="min-h-screen bg-page">
      <Header />
      
      <PageBand title="Mon tableau de bord" width="max-w-6xl">
        <p>{intro}</p>
      </PageBand>
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Statistics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
            <Card className="border-0 bg-[#1d4ed8] text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm">Documents</p>
                    <p className="text-3xl font-bold">{stats.totalDocuments}</p>
                  </div>
                  <FileText className="hidden h-10 w-10 shrink-0 sm:block text-blue-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-[#047857] text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm">Vues totales</p>
                    <p className="text-3xl font-bold">{stats.totalViews}</p>
                  </div>
                  <Eye className="hidden h-10 w-10 shrink-0 sm:block text-green-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-[#c2410c] text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-sm">Téléchargements</p>
                    <p className="text-3xl font-bold">{stats.totalDownloads}</p>
                  </div>
                  <Download className="hidden h-10 w-10 shrink-0 sm:block text-orange-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 bg-[#6d28d9] text-white">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-violet-100 text-sm">Note moyenne</p>
                    <p className="text-3xl font-bold">{stats.averageRating.toFixed(1)}</p>
                  </div>
                  <Star className="hidden h-10 w-10 shrink-0 sm:block text-violet-200" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Secondary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-purple-100 rounded-lg">
                    <MessageSquare className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.totalConversations}</p>
                    <p className="text-sm text-muted-foreground">Conversations</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-red-100 rounded-lg">
                    <Heart className="h-6 w-6 text-red-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.totalLikes}</p>
                    <p className="text-sm text-muted-foreground">Likes reçus</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-indigo-100 rounded-lg">
                    <TrendingUp className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stats.totalReplies}</p>
                    <p className="text-sm text-muted-foreground">Réponses reçues</p>
                  </div>
                </div>
              </CardContent>
            </Card>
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
                  <Card key={doc.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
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
                      <div className="flex items-center justify-between">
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
                  <Card key={doc.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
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
                      <div className="flex items-center justify-between">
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
                  <Card key={conv.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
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
