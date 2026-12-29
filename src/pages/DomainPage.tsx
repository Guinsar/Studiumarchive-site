import { isPublished } from '@/lib/documentStatus';
import { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Book, Eye, Download, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { DOMAINS, domainBySlug } from '@/lib/domains';
import { MemberGate } from '@/components/MemberGate';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import type { Database } from '@/integrations/supabase/types';

type Document = Database['public']['Tables']['documents']['Row'];

const LEVELS = ['Licence 1', 'Licence 2', 'Licence 3', 'Master', 'Doctorat'];

const setMeta = (selector: string, attr: string, value: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, value);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const DomainPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const info = domainBySlug(slug);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!info) return;
    let active = true;
    supabase
      .from('documents')
      .select('*')
      .eq('domain', info.name as Document['domain'])
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        setDocuments((data || []).filter(isPublished));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [info]);

  useEffect(() => {
    if (!info) return;
    const title = `Travaux étudiants en ${info.name} | StudiumArchive`;
    document.title = title;
    setMeta('meta[name="description"]', 'name', 'description', info.description.slice(0, 155));
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', info.description.slice(0, 155));

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}/domaine/${info.slug}`;

    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description: info.description,
      url: `${window.location.origin}/domaine/${info.slug}`,
    });
    document.head.appendChild(ld);
    return () => ld.remove();
  }, [info]);

  if (!info) return <Navigate to="/404" replace />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-4xl">
        <h1 className="text-3xl font-bold text-academic-navy mb-2">
          Travaux étudiants en {info.name}
        </h1>
        <p className="text-academic-slate mb-6">{info.description}</p>

        <nav className="flex flex-wrap gap-2 mb-8" aria-label="Autres domaines">
          {DOMAINS.filter((d) => d.slug !== info.slug).map((d) => (
            <Link
              key={d.slug}
              to={`/domaine/${d.slug}`}
              className="px-3 py-1 rounded-full bg-white text-academic-blue border border-academic-blue/30 hover:bg-academic-blue/10 text-sm transition-colors"
            >
              {d.name}
            </Link>
          ))}
        </nav>

        {loading && <p className="text-academic-slate">Chargement...</p>}

        {!loading && documents.length === 0 && (
          <MemberGate>
            <p className="text-academic-slate">Aucun document accessible dans ce domaine pour le moment.</p>
          </MemberGate>
        )}

        {LEVELS.map((level) => {
          const docs = documents.filter((d) => d.level === level);
          if (!docs.length) return null;
          return (
            <section key={level} className="mb-8">
              <h2 className="text-xl font-semibold text-academic-navy mb-3">
                {info.name} — {level} ({docs.length})
              </h2>
              <div className="space-y-3">
                {docs.map((doc) => (
                  <Card key={doc.id} className="border-0 bg-white/90 shadow-sm">
                    <CardContent className="p-4">
                      <Link
                        to={`/document/${doc.id}`}
                        className="font-medium text-academic-navy hover:text-academic-blue"
                      >
                        {doc.title}
                      </Link>
                      {doc.is_verified && <VerifiedBadge className="ml-2 align-middle" />}
                      {doc.description && (
                        <p className="text-sm text-academic-slate line-clamp-2 mt-1">{doc.description}</p>
                      )}
                      <div className="flex flex-wrap gap-4 text-xs text-academic-slate mt-2">
                        {doc.institution && (
                          <span className="flex items-center gap-1"><Book className="h-3 w-3" />{doc.institution}</span>
                        )}
                        {doc.year && (
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{doc.year}</span>
                        )}
                        <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{doc.views_count || 0}</span>
                        <span className="flex items-center gap-1"><Download className="h-3 w-3" />{doc.downloads_count || 0}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
};

export default DomainPage;
