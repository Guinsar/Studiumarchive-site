import { PageBand } from '@/components/PageBand';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BadgeCheck, ShieldAlert, AlertTriangle, UserPlus, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { toast } from '@/hooks/use-toast';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { WorkTypeSelect } from '@/components/WorkTypeSelect';
import { ReviewPanel } from '@/components/ReviewPanel';
import { DocumentStatusBadge } from '@/components/DocumentStatusBadge';
import { ReportsPanel } from '@/components/ReportsPanel';
import { AdminOverview } from '@/components/tableau/AdminOverview';
import { useMemberNames } from '@/hooks/useMemberNames';
import { salutation } from '@/lib/salutation';
import { ConfirmDelete } from '@/components/ConfirmDelete';
import { BackupPanel } from '@/components/BackupPanel';
import { useMemberCounts } from '@/hooks/useMemberCounts';
import { MemberApprovalPanel } from '@/components/MemberApprovalPanel';
import type { Database } from '@/integrations/supabase/types';
import { getDocumentStoragePath } from '@/lib/documentFiles';

type Document = Database['public']['Tables']['documents']['Row'];
type Comment = Database['public']['Tables']['comments']['Row'];

interface Moderator {
  id: string;
  user_id: string;
  role: string;
  full_name: string | null;
  email: string | null;
}

const Admin = () => {
  const { user } = useAuth();
  const { isAdmin, isModerator, loading: roleLoading } = useUserRole();
  const canModerate = isAdmin || isModerator;
  const [documents, setDocuments] = useState<Document[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [moderators, setModerators] = useState<Moderator[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: memberCounts } = useMemberCounts();
  const waiting = memberCounts?.pending.length ?? 0;
  const nameOf = useMemberNames(user ? [user.id] : []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Administration | StudiumArchive';
  }, []);

  const loadModerators = async () => {
    const { data: roles } = await supabase
      .from('user_roles')
      .select('id, user_id, role')
      .order('created_at', { ascending: false });

    if (!roles?.length) {
      setModerators([]);
      return;
    }

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', roles.map((r) => r.user_id));

    setModerators(
      roles.map((r) => {
        const p = profiles?.find((pr) => pr.id === r.user_id);
        return { ...r, full_name: p?.full_name ?? null, email: p?.email ?? null };
      })
    );
  };

  const load = async () => {
    const [docsRes, commentsRes] = await Promise.all([
      supabase.from('documents').select('*').order('created_at', { ascending: false }),
      supabase.from('comments').select('*').order('created_at', { ascending: false }).limit(50),
    ]);
    setDocuments(docsRes.data || []);
    setComments(commentsRes.data || []);
    if (isAdmin) await loadModerators();
    setLoading(false);
  };

  useEffect(() => {
    if (canModerate) load();
    else if (!roleLoading) setLoading(false);
  }, [canModerate, isAdmin, roleLoading]);

  const duplicates = useMemo(() => {
    const map = new Map<string, Document[]>();
    documents.forEach((d) => {
      const key = d.title.trim().toLowerCase();
      map.set(key, [...(map.get(key) || []), d]);
    });
    return [...map.values()].filter((group) => group.length > 1);
  }, [documents]);

  const pending = documents.filter((d) => d.status === 'pending');
  const filtered = documents.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));

  const toggleVerified = async (doc: Document) => {
    const next = !doc.is_verified;
    const { error } = await supabase.rpc('set_document_verification', {
      _document_id: doc.id,
      _verified: next,
    });
    if (error) {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' });
      return;
    }
    setDocuments((prev) => prev.map((d) => (d.id === doc.id ? { ...d, is_verified: next } : d)));
    toast({ title: next ? 'Travail certifié' : 'Certification retirée' });
  };

  const addModerator = async () => {
    const email = newEmail.trim().toLowerCase();
    if (!email) return;
    setAdding(true);

    const { error } = await supabase.rpc('assign_moderator_by_email', { _email: email });
    setAdding(false);
    if (error) {
      const description = error.message.includes('email_not_confirmed')
        ? "Cette adresse n'existe pas ou son e-mail n'a pas encore été confirmé."
        : error.message.includes('not_authorized')
          ? "Vous n'avez pas les droits nécessaires pour nommer un intervenant."
          : error.message;
      toast({ title: 'Erreur', description, variant: 'destructive' });
      return;
    }
    setNewEmail('');
    await loadModerators();
    toast({ title: 'Intervenant ajouté' });
  };

  const removeRole = async (id: string) => {
    const { error } = await supabase.from('user_roles').delete().eq('id', id);
    if (error) {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' });
      return;
    }
    setModerators((prev) => prev.filter((m) => m.id !== id));
    toast({ title: 'Rôle retiré' });
  };

  const deleteDocument = async (doc: Document) => {
    if (doc.file_url) {
      const storagePath = getDocumentStoragePath(doc.file_url);
      if (storagePath) {
        const { error: storageError } = await supabase.storage.from('documents').remove([storagePath]);
        if (storageError) {
          toast({
            title: 'Suppression impossible',
            description: "Le fichier associé n'a pas pu être supprimé. Le document est conservé.",
            variant: 'destructive',
          });
          return;
        }
      }
    }

    const { error } = await supabase.from('documents').delete().eq('id', doc.id);
    if (error) {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' });
      return;
    }
    setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    toast({ title: 'Document et fichier supprimés', reaction: 'suppression' });
  };

  const deleteComment = async (id: string) => {
    const { error } = await supabase.from('comments').delete().eq('id', id);
    if (error) {
      toast({ title: 'Erreur', description: error.message, variant: 'destructive' });
      return;
    }
    setComments((prev) => prev.filter((c) => c.id !== id));
    toast({ title: 'Commentaire supprimé', reaction: 'suppression' });
  };

  if (roleLoading || loading) {
    return (
      <div className="min-h-screen bg-page">
        <Header />
        <main className="container mx-auto px-4 py-12 text-academic-slate">Chargement...</main>
      </div>
    );
  }

  if (!canModerate) {
    return (
      <div className="min-h-screen bg-page">
        <Header />
        <main className="container mx-auto px-4 py-16 text-center">
          <ShieldAlert className="h-12 w-12 text-academic-slate mx-auto mb-4" />
          <h1 className="text-2xl text-academic-navy mb-2">Accès réservé aux administrateurs</h1>
          <p className="text-academic-slate">Vous n'avez pas les droits nécessaires pour voir cette page.</p>
        </main>
      </div>
    );
  }

  // Sans onglet demandé, on ouvre l'accueil, qui montre ce qui attend une décision.
  const tab = searchParams.get('onglet') || 'home';
  const home = tab === 'home';

  return (
    <div className="min-h-screen bg-page">
      <Header />
      <PageBand title={home ? `${salutation()} ${user ? nameOf(user.id) : ''}` : isAdmin ? 'Administration' : 'Espace intervenant'}>
        {home ? <p>Le site, vos membres et leurs travaux, en un coup d'œil.</p> : <p>
          {documents.length} documents, dont {pending.length} à valider et {documents.filter((d) => d.is_verified).length} certifiés
        </p>}
      </PageBand>
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Tabs value={tab} onValueChange={(value) => setSearchParams(value === 'home' ? {} : { onglet: value })}>
          {/* Sur l'accueil, les raccourcis remplacent les onglets. */}
          {!home && <TabsList className="mb-4 h-auto flex-wrap justify-start">
            <TabsTrigger value="home">Accueil</TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="members">
                Membres{memberCounts && ` (${memberCounts.total})`}{waiting > 0 && `, ${waiting} en attente`}
              </TabsTrigger>
            )}
            <TabsTrigger value="review">À valider ({pending.length})</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="duplicates">Doublons</TabsTrigger>
            <TabsTrigger value="reports">Signalements</TabsTrigger>
            {isAdmin && <TabsTrigger value="comments">Commentaires</TabsTrigger>}
            {isAdmin && <TabsTrigger value="team">Intervenants</TabsTrigger>}
            {isAdmin && <TabsTrigger value="backup">Sauvegarde</TabsTrigger>}
          </TabsList>}

          <TabsContent value="home" className="mt-0">
            <AdminOverview isAdmin={isAdmin} />
          </TabsContent>

          <TabsContent value="review">
            <ReviewPanel
              documents={pending}
              onReviewed={(id, changes) =>
                setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...changes } : d)))}
            />
          </TabsContent>

          <TabsContent value="documents" className="space-y-3">
            <Input
              placeholder="Rechercher un document..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-white"
            />
            {filtered.map((doc) => (
              <Card key={doc.id} className="border-0 bg-white">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                  <div className="min-w-0">
                    <Link to={`/document/${doc.id}`} className="font-medium text-academic-navy hover:underline">
                      {doc.title}
                    </Link>
                    <p className="text-sm text-academic-slate">
                      {doc.domain} · {doc.level} · {doc.institution || 'Sans établissement'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <WorkTypeSelect
                      documentId={doc.id}
                      title={doc.title}
                      value={doc.work_type}
                      onChanged={(work_type) =>
                        setDocuments((prev) => prev.map((d) => (d.id === doc.id ? { ...d, work_type } : d)))}
                    />
                    <DocumentStatusBadge status={doc.status} />
                    {doc.is_verified && <VerifiedBadge />}
                    <Button size="sm" variant={doc.is_verified ? 'outline' : 'default'} onClick={() => toggleVerified(doc)}>
                      <BadgeCheck className="h-4 w-4 mr-1" />
                      {doc.is_verified ? 'Retirer' : 'Certifier'}
                    </Button>
                    {isAdmin && (
                      <ConfirmDelete
  label={`Supprimer : ${doc.title}`}
  title="Supprimer ce travail ?"
  description={`« ${doc.title} », son PDF, ses notes et ses commentaires seront supprimés définitivement. L'auteur n'est pas prévenu.`}
  action="Supprimer définitivement"
  onConfirm={() => deleteDocument(doc)}
/>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="duplicates" className="space-y-3">
            {duplicates.length === 0 && <p className="text-academic-slate">Aucun doublon détecté.</p>}
            {duplicates.map((group) => (
              <Card key={group[0].id} className="border-0 bg-white">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">{group.length} documents portent le même titre</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {group.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between gap-3 text-sm">
                      <Link to={`/document/${doc.id}`} className="text-academic-navy hover:underline truncate">
                        {doc.title} — {doc.institution || 'Sans établissement'} ({doc.year || 's.d.'})
                      </Link>
                      {isAdmin && (
                        <ConfirmDelete
  label={`Supprimer : ${doc.title}`}
  title="Supprimer ce travail ?"
  description={`« ${doc.title} », son PDF, ses notes et ses commentaires seront supprimés définitivement. L'auteur n'est pas prévenu.`}
  action="Supprimer définitivement"
  onConfirm={() => deleteDocument(doc)}
/>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="reports">
            <ReportsPanel />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="comments" className="space-y-3">
              {comments.length === 0 && <p className="text-academic-slate">Aucun commentaire.</p>}
              {comments.map((c) => (
                <Card key={c.id} className="border-0 bg-white">
                  <CardContent className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-academic-slate">{c.content}</p>
                      <Link to={`/document/${c.document_id}`} className="text-xs text-academic-blue hover:underline">
                        Voir le document
                      </Link>
                    </div>
                    <ConfirmDelete
  label="Supprimer ce commentaire"
  title="Supprimer ce commentaire ?"
  description={c.content}
  action="Supprimer"
  onConfirm={() => deleteComment(c.id)}
/>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          )}

          {isAdmin && (
            <TabsContent value="team" className="space-y-4">
              <Card className="border-0 bg-white">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2 text-academic-navy font-medium">
                    <UserPlus className="h-4 w-4" />
                    Nommer un intervenant
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-sm text-academic-slate">
                    La personne doit déjà avoir un compte avec une adresse e-mail confirmée. Elle pourra certifier ou retirer la certification des travaux,
                    sans pouvoir supprimer de contenu ni nommer d'autres intervenants.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      type="email"
                      placeholder="adresse@exemple.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addModerator();
                        }
                      }}
                      className="bg-white"
                    />
                    <Button onClick={addModerator} disabled={adding || !newEmail.trim()}>
                      Ajouter
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {moderators.length === 0 && <p className="text-academic-slate">Aucun rôle attribué pour le moment.</p>}
              {moderators.map((m) => (
                <Card key={m.id} className="border-0 bg-white">
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-academic-navy flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-academic-blue" />
                        {m.full_name || m.email || 'Utilisateur'}
                      </p>
                      <p className="text-sm text-academic-slate truncate">
                        {m.email} · {m.role === 'admin' ? 'Administrateur' : m.role === 'moderator' ? 'Intervenant' : 'Membre'}
                      </p>
                    </div>
                    {m.user_id !== user?.id && (
                      <ConfirmDelete
  label={`Retirer le rôle de ${m.full_name || m.email || 'cet utilisateur'}`}
  title="Retirer ce rôle ?"
  description={`${m.full_name || m.email || 'Cette personne'} ne pourra plus valider ni certifier de travaux. Son compte est conservé.`}
  action="Retirer le rôle"
  onConfirm={() => removeRole(m.id)}
/>
                    )}
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          )}

          {isAdmin && (
            <TabsContent value="members">
              <MemberApprovalPanel />
            </TabsContent>
          )}

          {isAdmin && (
            <TabsContent value="backup">
              <BackupPanel />
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
};

export default Admin;
