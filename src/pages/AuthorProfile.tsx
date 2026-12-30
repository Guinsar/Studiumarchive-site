import { PageBand } from '@/components/PageBand';
import { MemberAvatar } from '@/components/MemberAvatar';
import { isPublished } from '@/lib/documentStatus';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Book, Star, FileText, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { MemberGate } from '@/components/MemberGate';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { ClickableTag } from '@/components/ClickableTag';
import type { Database } from '@/integrations/supabase/types';

type Profile = Database['public']['Views']['public_profiles']['Row'];
type Document = Database['public']['Tables']['documents']['Row'];

const AuthorProfile = () => {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      const [profileRes, docsRes] = await Promise.all([
        supabase.from('public_profiles').select('id, full_name, institution, bio, avatar_url').eq('id', id).maybeSingle(),
        supabase.from('documents').select('*').eq('user_id', id).order('created_at', { ascending: false }),
      ]);
      setProfile(profileRes.data);
      setDocuments((docsRes.data || []).filter(isPublished));
      setLoading(false);
    };
    load();
  }, [id]);

  useEffect(() => {
    if (!profile) return;
    const name = profile.full_name || 'Auteur';
    document.title = `${name.slice(0, 40)} — Travaux | StudiumArchive`;
    const desc = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (desc) desc.content = `Travaux académiques publiés par ${name} sur StudiumArchive.`.slice(0, 155);
  }, [profile]);

  const totalViews = documents.reduce((sum, d) => sum + (d.views_count || 0), 0);
  const rated = documents.filter((d) => (d.ratings_count || 0) > 0);
  const avgRating = rated.length
    ? (rated.reduce((s, d) => s + Number(d.average_rating || 0), 0) / rated.length).toFixed(1)
    : '—';

  return (
    <div className="min-h-screen bg-page">
      <Header />
      {profile && (
        <PageBand
          title={profile.full_name || 'Auteur anonyme'}
          width="max-w-4xl"
          aside={
            <MemberAvatar
              id={profile.id!}
              name={profile.full_name || 'Auteur anonyme'}
              className="h-20 w-20 text-3xl sm:h-24 sm:w-24"
            />
          }
        >
          {profile.institution && <p>{profile.institution}</p>}
        </PageBand>
      )}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {loading && <p className="text-academic-slate">Chargement du profil...</p>}

        {!loading && !profile && (
          <MemberGate>
            <div className="text-center py-16">
              <h1 className="text-2xl text-academic-navy mb-2">Auteur introuvable</h1>
              <p className="text-academic-slate">Ce profil n'existe pas.</p>
            </div>
          </MemberGate>
        )}

        {profile && (
          <>
            <Card className="border-0 bg-white mb-6">
              <CardContent className="space-y-4 pt-6">
                {profile.bio && <p className="text-academic-slate">{profile.bio}</p>}
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center bg-slate-50 rounded-lg py-3">
                    <FileText className="h-5 w-5 mx-auto text-academic-blue mb-1" />
                    <p className="font-semibold text-academic-navy">{documents.length}</p>
                    <p className="text-xs text-academic-slate">Travaux</p>
                  </div>
                  <div className="text-center bg-slate-50 rounded-lg py-3">
                    <Star className="h-5 w-5 mx-auto text-academic-gold mb-1" />
                    <p className="font-semibold text-academic-navy">{avgRating}</p>
                    <p className="text-xs text-academic-slate">Note moyenne</p>
                  </div>
                  <div className="text-center bg-slate-50 rounded-lg py-3">
                    <Eye className="h-5 w-5 mx-auto text-indigo-600 mb-1" />
                    <p className="font-semibold text-academic-navy">{totalViews}</p>
                    <p className="text-xs text-academic-slate">Vues cumulées</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <h2 className="text-lg text-academic-navy mb-3">Travaux publiés</h2>
            <div className="space-y-3">
              {documents.length === 0 && (
                <MemberGate>
                  <p className="text-academic-slate">Aucun travail accessible pour le moment.</p>
                </MemberGate>
              )}
              {documents.map((doc) => (
                <Card key={doc.id} className="border-0 bg-white">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link to={`/document/${doc.id}`} className="font-medium text-academic-navy hover:underline">
                        {doc.title}
                      </Link>
                      {doc.is_verified && <VerifiedBadge />}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ClickableTag tag={doc.domain} variant="domain" />
                      <ClickableTag tag={doc.level} variant="level" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default AuthorProfile;
