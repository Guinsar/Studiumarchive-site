import { MemberAvatar } from '@/components/MemberAvatar';
import { colorFor } from '@/lib/colors';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Download, Eye, Calendar, Book, ArrowLeft, Copy } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';
import { DocumentRating } from '@/components/DocumentRating';
import { DocumentComments } from '@/components/DocumentComments';
import { FavoriteButton } from '@/components/FavoriteButton';
import { SubjectBlock } from '@/components/SubjectBlock';
import { Tampon } from '@/components/animations/Tampon';
import { useAuth } from '@/hooks/useAuth';
import { PdfPreview } from '@/components/PdfPreview';
import { SocialShare } from '@/components/SocialShare';
import { ClickableTag } from '@/components/ClickableTag';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { AddToCollection } from '@/components/AddToCollection';
import { SimilarDocuments } from '@/components/SimilarDocuments';
import { MemberGate } from '@/components/MemberGate';
import { isPublished } from '@/lib/documentStatus';
import { DocumentStatusBadge } from '@/components/DocumentStatusBadge';
import { ThanksButton } from '@/components/ThanksButton';
import { ReportDialog } from '@/components/ReportDialog';
import { apaCitation, bibtexEntry } from '@/lib/citations';
import { isCitable } from '@/lib/workTypes';
import { downloadDocument } from '@/lib/documentFiles';

type Document = Database['public']['Tables']['documents']['Row'];

const setMeta = (selector: string, attr: string, value: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, value);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const DocumentPage = () => {
  const { id } = useParams<{ id: string }>();
  const [doc, setDoc] = useState<Document | null>(null);
  const [authorName, setAuthorName] = useState<string>('Auteur inconnu');
  const [verifierName, setVerifierName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [stampedId, setStampedId] = useState<string | null>(null);

  // L'auteur voit le tampon la première fois qu'il ouvre son travail publié.
  useEffect(() => {
    if (!doc || !user || doc.user_id !== user.id || !isPublished(doc)) return;
    const key = `tampon-${doc.id}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, 'vu');
    } catch {
      return;
    }
    setStampedId(doc.id);
  }, [doc, user]);
  const stamped = !!doc && stampedId === doc.id;

  useEffect(() => {
    if (!id) return;
    let active = true;

    const load = async () => {
      const { data, error } = await supabase.from('documents').select('*').eq('id', id).maybeSingle();
      if (!active) return;
      if (error || !data) {
        setLoading(false);
        return;
      }
      setDoc(data);
      setLoading(false);

      const { data: profile } = await supabase
        .from('public_profiles')
        .select('full_name')
        .eq('id', data.user_id)
        .maybeSingle();
      if (active && profile?.full_name) setAuthorName(profile.full_name);

      if (data.verified_by) {
        const { data: verifier } = await supabase
          .from('public_profiles')
          .select('full_name')
          .eq('id', data.verified_by)
          .maybeSingle();
        if (active) setVerifierName(verifier?.full_name || 'un intervenant');
      }

      const { error: viewError } = await supabase.rpc('increment_document_views', { _document_id: data.id });
      if (viewError) console.error('Error incrementing document views:', viewError);
    };

    load();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!doc) return;
    const title = `${doc.title.slice(0, 45)} | StudiumArchive`;
    const description = (doc.description || `${doc.domain} — ${doc.level}. Document académique disponible sur StudiumArchive.`).slice(0, 155);
    document.title = title;
    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.href;

    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ScholarlyArticle',
      headline: doc.title,
      description: doc.description || undefined,
      datePublished: doc.year ? `${doc.year}` : undefined,
      author: { '@type': 'Person', name: authorName },
      publisher: doc.institution ? { '@type': 'Organization', name: doc.institution } : undefined,
      keywords: doc.keywords?.join(', '),
    });
    document.head.appendChild(ld);
    return () => {
      ld.remove();
    };
  }, [doc, authorName]);

  const citationApa = doc ? apaCitation({ ...doc, authorName }) : '';
  const citationBibtex = doc ? bibtexEntry({ ...doc, authorName }) : '';

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: 'Copié', reaction: 'partage', description: `${label} copiée dans le presse-papiers.` });
  };

  const handleDownload = async () => {
    if (!doc?.file_url) return;
    try {
      await downloadDocument(doc);
    } catch {
      toast({ title: 'Erreur', description: 'Impossible de télécharger ce document.', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-page">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Link to="/?tab=library" className="inline-flex items-center gap-2 text-academic-blue mb-6 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Retour à la bibliothèque
        </Link>

        {loading && <p className="text-academic-slate">Chargement du document...</p>}

        {!loading && !doc && (
          <MemberGate>
            <div className="text-center py-16">
              <h1 className="text-2xl text-academic-navy mb-2">Document introuvable</h1>
              <p className="text-academic-slate">
                Ce document n'existe pas, attend sa validation, ou votre compte n'est pas encore validé.
              </p>
            </div>
          </MemberGate>
        )}

        {doc && (
          <article className="space-y-6">
            <Card className={`overflow-hidden rounded-[0.25rem_1.5rem_1.5rem_0.25rem] border-0 bg-white ${stamped ? 'secousse' : ''}`}>
              <div className={`relative flex text-white ${stamped ? 'pb-20 sm:pb-0' : ''}`} style={{ backgroundColor: colorFor(doc.id) }}>
                <span aria-hidden="true" className={`ml-4 w-2 shrink-0 bg-[#ffc93c] ${stamped ? '-mb-20 sm:mb-0' : ''}`} />
                {stamped && (
                  <Tampon ton="clair" date={doc.reviewed_at ? new Date(doc.reviewed_at) : undefined} className="bottom-4 right-5 sm:bottom-6 sm:right-8" />
                )}
                <div className="min-w-0 px-5 py-8 sm:px-8 sm:py-12">
                  <h1 className="break-words text-2xl leading-snug sm:text-4xl sm:leading-tight">{doc.title}</h1>
                  <Link to={`/auteur/${doc.user_id}`} className="mt-5 inline-flex items-center gap-3 font-semibold hover:underline">
                    <span className="rounded-full ring-2 ring-white">
                      <MemberAvatar id={doc.user_id} name={authorName} />
                    </span>
                    {authorName}
                  </Link>
                </div>
              </div>
              <CardHeader className="space-y-4">
                {doc.file_url && (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <PdfPreview
                      fileUrl={doc.file_url}
                      title={doc.title}
                      trigger={
                        <Button className="flex-1">
                          <Eye className="h-4 w-4 mr-2" /> Prévisualiser
                        </Button>
                      }
                    />
                    <Button onClick={handleDownload} variant="outline" className="flex-1">
                      <Download className="h-4 w-4 mr-2" /> Télécharger
                    </Button>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {doc.is_verified && <VerifiedBadge />}
                  <FavoriteButton documentId={doc.id} variant="icon" />
                  <AddToCollection documentId={doc.id} variant="icon" />
                  <SocialShare path={`/document/${doc.id}`} title={doc.title} description={doc.description || ''} />
                  <ReportDialog documentId={doc.id} variant="icon" />
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm text-academic-slate">
                  {doc.institution && (
                    <span className="flex items-center gap-1"><Book className="h-4 w-4" />{doc.institution}</span>
                  )}
                  {doc.year && (
                    <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />{doc.year}</span>
                  )}
                  <span className="flex items-center gap-1"><Eye className="h-4 w-4" />{doc.views_count || 0}</span>
                  <span className="flex items-center gap-1"><Download className="h-4 w-4" />{doc.downloads_count || 0}</span>
                </div>
                {doc.is_verified && (
                  <p className="text-sm text-green-700 dark:text-green-400">
                    Travail certifié{verifierName ? ` par ${verifierName}` : ''}
                    {doc.verified_at ? ` le ${new Date(doc.verified_at).toLocaleDateString('fr-FR')}` : ''}.
                  </p>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {!isPublished(doc) && (
                  <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    <DocumentStatusBadge status={doc.status} />
                    <p className="mt-2">
                      {doc.review_note || "Seuls l'auteur et les responsables du site voient ce travail pour l'instant."}
                    </p>
                  </div>
                )}
                <SubjectBlock doc={doc} />
                {doc.description && <p className="text-academic-slate">{doc.description}</p>}

                <div className="flex flex-wrap gap-2">
                  {doc.work_type && <ClickableTag tag={doc.work_type} variant="type" />}
                  {doc.course && <ClickableTag tag={doc.course} variant="course" />}
                  <ClickableTag tag={doc.domain} variant="domain" />
                  <ClickableTag tag={doc.level} variant="level" />
                  {doc.keywords?.map((k) => <ClickableTag key={k} tag={k} />)}
                </div>

                {isPublished(doc) && (
                  <ThanksButton
                    documentId={doc.id}
                    authorId={doc.user_id}
                    count={doc.thanks_count ?? 0}
                    onChanged={(thanks_count) => setDoc((previous) => previous && { ...previous, thanks_count })}
                  />
                )}

                <DocumentRating
                  documentId={doc.id}
                  averageRating={doc.average_rating || 0}
                  ratingsCount={doc.ratings_count || 0}
                />
              </CardContent>
            </Card>

            {isCitable(doc) ? (
              <Card className="border-0 bg-white">
                <CardHeader>
                  <h2 className="text-lg text-academic-navy">Citer ce document</h2>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-academic-navy mb-1">APA</p>
                    <p className="text-sm text-academic-slate bg-slate-50 rounded p-3 [overflow-wrap:anywhere]">{citationApa}</p>
                    <Button variant="ghost" size="sm" className="mt-1" onClick={() => copy(citationApa, 'Citation APA')}>
                      <Copy className="h-4 w-4 mr-2" /> Copier
                    </Button>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-academic-navy mb-1">BibTeX</p>
                    <pre tabIndex={0} aria-label="Citation BibTeX" className="text-xs text-academic-slate bg-slate-50 rounded p-3 overflow-x-auto whitespace-pre-wrap">{citationBibtex}</pre>
                    <Button variant="ghost" size="sm" className="mt-1" onClick={() => copy(citationBibtex, 'Entrée BibTeX')}>
                      <Copy className="h-4 w-4 mr-2" /> Copier
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <section className="forme-pli bg-[#fff3cf] p-6 text-[#1e2a5e]">
                <h2 className="text-lg">Avant d'utiliser ce travail</h2>
                <p className="mt-2">
                  Travail d'étudiant, à utiliser comme aide. Vérifiez les sources et citez-les directement. Si vous
                  reprenez une idée ou un passage, mentionnez l'auteur.
                </p>
              </section>
            )}

            <Card className="border-0 bg-white">
              <CardHeader>
                <h2 className="text-lg text-academic-navy">Commentaires</h2>
              </CardHeader>
              <CardContent>
                <DocumentComments documentId={doc.id} />
              </CardContent>
            </Card>

            <SimilarDocuments domain={doc.domain} level={doc.level} currentId={doc.id} />
          </article>
        )}
      </main>
    </div>
  );
};

export default DocumentPage;
