import { isPublished } from '@/lib/documentStatus';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Star, Eye, Book } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { VerifiedBadge } from './VerifiedBadge';

type Document = Database['public']['Tables']['documents']['Row'];

type DomainType = Database['public']['Enums']['domain_type'];
type LevelType = Database['public']['Enums']['level_type'];

interface SimilarDocumentsProps {
  domain: DomainType;
  level: LevelType;
  currentId: string;
}

export const SimilarDocuments = ({ domain, level, currentId }: SimilarDocumentsProps) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      // Same domain + level first, fall back to same domain only.
      let { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('domain', domain)
        .eq('level', level)
        .neq('id', currentId)
        .order('average_rating', { ascending: false })
        .order('views_count', { ascending: false })
        .limit(4);

      if ((!data || data.length < 4) && !error) {
        const existing = new Set((data || []).map((d) => d.id));
        const { data: more } = await supabase
          .from('documents')
          .select('*')
          .eq('domain', domain)
          .neq('id', currentId)
          .order('average_rating', { ascending: false })
          .limit(8);
        const extra = (more || []).filter((d) => !existing.has(d.id)).slice(0, 4 - (data?.length || 0));
        data = [...(data || []), ...extra];
      }

      setDocuments((data || []).filter(isPublished).slice(0, 4));
      setLoading(false);
    };
    load();
  }, [domain, level, currentId]);

  if (loading || documents.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-base font-semibold text-academic-navy">Documents similaires</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {documents.map((doc) => (
          <Link key={doc.id} to={`/document/${doc.id}`}>
            <Card className="hover:shadow-lg transition-shadow border-0 bg-card/90 backdrop-blur-sm h-full">
              <CardContent className="p-4 space-y-2">
                <h4 className="text-sm font-semibold text-academic-navy hover:text-academic-blue transition-colors line-clamp-2 flex items-start gap-1">
                  <span>{doc.title}</span>
                  {doc.is_verified && <VerifiedBadge />}
                </h4>
                <div className="flex flex-wrap items-center gap-3 text-xs text-academic-slate">
                  {doc.institution && (
                    <span className="flex items-center gap-1"><Book className="h-3 w-3" />{doc.institution}</span>
                  )}
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-academic-gold fill-current" />
                    {(doc.average_rating || 0).toFixed(1)}
                  </span>
                  <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{doc.views_count || 0}</span>
                </div>
                {doc.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">{doc.description}</p>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
};
