import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  FolderOpen, Plus, Trash2, Eye, Download, Star, Book, Globe, Lock, ArrowLeft, Loader2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useCollections } from '@/hooks/useCollections';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Database } from '@/integrations/supabase/types';

type Document = Database['public']['Tables']['documents']['Row'];
type Collection = Database['public']['Tables']['collections']['Row'];

interface CollectionWithDocs extends Collection {
  items?: Document[];
}

export default function CollectionsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { collections, createCollection, deleteCollection, updateCollection, fetchCollections } = useCollections();
  const { toast } = useToast();
  const [detailed, setDetailed] = useState<CollectionWithDocs[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate('/auth');
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && collections.length >= 0) loadDetails();
  }, [user, collections]);

  const loadDetails = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: items, error } = await supabase
        .from('collection_items')
        .select('collection_id, document_id, documents(*)')
        .eq('user_id', user.id);
      if (error) throw error;

      const map = new Map<string, Document[]>();
      (items || []).forEach((row: any) => {
        if (row.documents) {
          const arr = map.get(row.collection_id) || [];
          arr.push(row.documents as Document);
          map.set(row.collection_id, arr);
        }
      });

      setDetailed(collections.map((c) => ({ ...c, items: map.get(c.id) || [] })));
    } catch (error) {
      console.error('Error loading collection details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    const created = await createCollection(name.trim(), description.trim() || undefined, isPublic);
    setCreating(false);
    if (created) {
      setName('');
      setDescription('');
      setIsPublic(false);
    }
  };

  const toggleVisibility = async (c: Collection) => {
    await updateCollection(c.id, { is_public: !c.is_public });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-academic-blue" />
      </div>
    );
  }
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-academic-blue mb-6 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Tableau de bord
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-academic-navy">Mes collections</h1>
            <p className="text-academic-slate">Organisez vos documents dans des listes thématiques partageables.</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="bg-academic-blue hover:bg-blue-700 text-white">
                <Plus className="h-4 w-4 mr-2" /> Nouvelle collection
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Créer une collection</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input placeholder="Nom de la collection" value={name} onChange={(e) => setName(e.target.value)} />
                <Textarea placeholder="Description (optionnelle)" value={description} onChange={(e) => setDescription(e.target.value)} />
                <label className="flex items-center gap-2 text-sm text-academic-slate cursor-pointer">
                  <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="rounded" />
                  Collection publique (partageable)
                </label>
                <Button className="w-full bg-academic-blue hover:bg-blue-700 text-white" disabled={!name.trim() || creating} onClick={handleCreate}>
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Créer la collection'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-16"><Loader2 className="h-8 w-8 animate-spin text-academic-blue mx-auto" /></div>
        ) : detailed.length === 0 ? (
          <Card className="border-0 bg-card/90 backdrop-blur-sm shadow-lg">
            <CardContent className="py-16 text-center">
              <FolderOpen className="h-16 w-16 text-academic-slate mx-auto mb-4" />
              <h3 className="text-xl text-academic-navy mb-2">Aucune collection</h3>
              <p className="text-academic-slate mb-4">Créez votre première collection pour organiser vos documents.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {detailed.map((c) => (
              <Card key={c.id} className="border-0 bg-card/90 backdrop-blur-sm shadow-lg">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl text-academic-navy flex items-center gap-2">
                        {c.name}
                        <Badge variant={c.is_public ? 'default' : 'secondary'} className="text-xs font-normal">
                          {c.is_public ? <><Globe className="h-3 w-3 mr-1" />Publique</> : <><Lock className="h-3 w-3 mr-1" />Privée</>}
                        </Badge>
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        Créée le {format(new Date(c.created_at), 'dd MMMM yyyy', { locale: fr })} · {(c.items || []).length} document(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => toggleVisibility(c)} title="Changer la visibilité">
                        {c.is_public ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteCollection(c.id)} title="Supprimer" className="text-red-500 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {c.description && <p className="text-sm text-academic-slate mt-2">{c.description}</p>}
                </CardHeader>
                <CardContent>
                  {(c.items || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">Aucun document dans cette collection.</p>
                  ) : (
                    <div className="space-y-2">
                      {c.items!.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/40 hover:bg-muted transition-colors">
                          <Link to={`/document/${doc.id}`} className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-academic-navy hover:text-academic-blue line-clamp-1">{doc.title}</p>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                              {doc.institution && <span className="flex items-center gap-1"><Book className="h-3 w-3" />{doc.institution}</span>}
                              <span className="flex items-center gap-1"><Star className="h-3 w-3 text-academic-gold fill-current" />{(doc.average_rating || 0).toFixed(1)}</span>
                              <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{doc.views_count || 0}</span>
                              <span className="flex items-center gap-1"><Download className="h-3 w-3" />{doc.downloads_count || 0}</span>
                            </div>
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
