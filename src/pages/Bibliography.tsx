import { PageBand } from '@/components/PageBand';
import { isPublished } from '@/lib/documentStatus';
import { isCitable, workTypeLabel } from '@/lib/workTypes';
import { useEffect, useMemo, useState } from 'react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Download, Printer, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { toBibtex, toCsv, downloadText, printBibliography, type CitableDocument } from '@/lib/citations';
import type { Database } from '@/integrations/supabase/types';

type Document = Database['public']['Tables']['documents']['Row'];

const Bibliography = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [authors, setAuthors] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Exporter une bibliographie | StudiumArchive';
    const load = async () => {
      const { data } = await supabase.from('documents').select('*').order('title');
      const docs = (data || []).filter((doc) => isPublished(doc) && isCitable(doc));
      setDocuments(docs);
      const ids = [...new Set(docs.map((d) => d.user_id))];
      if (ids.length) {
        const { data: profiles } = await supabase.from('public_profiles').select('id, full_name').in('id', ids);
        setAuthors(Object.fromEntries((profiles || []).map((p) => [p.id, p.full_name || 'Auteur inconnu'])));
      }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = documents.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));

  const citable = useMemo<CitableDocument[]>(
    () =>
      documents
        .filter((d) => selected.has(d.id))
        .map((d) => ({
          id: d.id,
          title: d.title,
          year: d.year,
          institution: d.institution,
          domain: d.domain,
          level: d.level,
          work_type: d.work_type,
          authorName: authors[d.user_id],
        })),
    [documents, selected, authors],
  );

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const guard = () => {
    if (citable.length === 0) {
      toast({ title: 'Aucune sélection', description: 'Sélectionnez au moins un document.', variant: 'destructive' });
      return false;
    }
    return true;
  };

  return (
    <div className="min-h-screen bg-page">
      <Header />
      <PageBand title="Exporter une bibliographie" width="max-w-4xl">
        <p>Cochez des mémoires ou des thèses, puis exportez leurs références en BibTeX, CSV ou PDF.</p>
      </PageBand>
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <Button onClick={() => guard() && downloadText(toBibtex(citable), 'bibliographie.bib', 'application/x-bibtex')}>
            <Download className="h-4 w-4 mr-2" /> BibTeX
          </Button>
          <Button variant="outline" onClick={() => guard() && downloadText(toCsv(citable), 'bibliographie.csv', 'text/csv')}>
            <FileText className="h-4 w-4 mr-2" /> CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (!guard()) return;
              if (!printBibliography(citable)) {
                toast({ title: 'Fenêtre bloquée', description: "Autorisez les pop-ups pour générer le PDF.", variant: 'destructive' });
              }
            }}
          >
            <Printer className="h-4 w-4 mr-2" /> PDF
          </Button>
          <span className="self-center text-sm text-academic-slate">{selected.size} sélectionné(s)</span>
        </div>

        <Input
          placeholder="Filtrer les documents..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-white mb-4"
        />

        {loading && <p className="text-academic-slate">Chargement...</p>}

        {!loading && filtered.length === 0 && (
          <p className="text-academic-slate">
            Aucun mémoire ni aucune thèse ici. Les autres travaux servent d'aide, mais ne se citent pas comme source.
          </p>
        )}

        <div className="space-y-2">
          {filtered.map((doc) => (
            <Card key={doc.id} className="border-0 bg-white">
              <CardContent className="p-4 flex items-start gap-3">
                <Checkbox
                  id={`doc-${doc.id}`}
                  checked={selected.has(doc.id)}
                  onCheckedChange={() => toggle(doc.id)}
                  className="mt-1"
                />
                <label htmlFor={`doc-${doc.id}`} className="cursor-pointer">
                  <span className="font-medium text-academic-navy flex items-center gap-2 flex-wrap">
                    {doc.title}
                    {doc.is_verified && <VerifiedBadge />}
                  </span>
                  <span className="block text-sm text-academic-slate">
                    {authors[doc.user_id] || 'Auteur inconnu'} · {doc.year || 's.d.'} · {doc.domain} · {workTypeLabel(doc.work_type ?? '')}
                  </span>
                </label>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Bibliography;
