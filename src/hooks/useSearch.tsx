import { isPublished } from '@/lib/documentStatus';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cleanCourse } from '@/lib/subjects';
import type { Database } from '@/integrations/supabase/types';

type Document = Database['public']['Tables']['documents']['Row'];

export interface SearchFilters {
  query: string;
  author: string;
  institution: string;
  course: string;
  domain: string;
  level: string;
  yearFrom: string;
  yearTo: string;
  minRating: string;
}

export const useSearch = () => {
  const [results, setResults] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const { toast } = useToast();

  const search = async (filters: SearchFilters, withSubjects: boolean) => {
    setLoading(true);
    setSearched(true);

    try {
      let query = supabase
        .from('documents')
        .select('*');

      // Text search in title, description, keywords
      // Les virgules, parenthèses et accolades font partie de la syntaxe du filtre : on les retire.
      const term = filters.query.replace(/[%_,(){}"\\]/g, ' ').replace(/\s+/g, ' ').trim();
      if (term) {
        const subjectFilter = withSubjects ? `,course.ilike.%${term}%,assignment.ilike.%${term}%` : '';
        query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,keywords.cs.{${term}}${subjectFilter}`);
      }

      if (withSubjects && filters.course) {
        query = query.ilike('course', `%${cleanCourse(filters.course)}%`);
      }

      // Institution filter
      if (filters.institution) {
        query = query.ilike('institution', `%${filters.institution}%`);
      }

      // Domain filter
      if (filters.domain && filters.domain !== 'Tous les domaines') {
        query = query.eq('domain', filters.domain as Database['public']['Enums']['domain_type']);
      }

      // Level filter
      if (filters.level && filters.level !== 'Tous les niveaux') {
        query = query.eq('level', filters.level as Database['public']['Enums']['level_type']);
      }

      // Year range filter
      if (filters.yearFrom) {
        query = query.gte('year', parseInt(filters.yearFrom));
      }
      if (filters.yearTo) {
        query = query.lte('year', parseInt(filters.yearTo));
      }

      // Minimum rating filter
      if (filters.minRating) {
        query = query.gte('average_rating', parseInt(filters.minRating));
      }

      // If author filter is provided, we need to join with profiles
      if (filters.author) {
        const { data: profiles, error: profileError } = await supabase
          .from('public_profiles')
          .select('id')
          .ilike('full_name', `%${filters.author}%`);

        if (profileError) throw profileError;

        if (profiles && profiles.length > 0) {
          const userIds = profiles.map(p => p.id);
          query = query.in('user_id', userIds);
        } else {
          // No matching authors found
          setResults([]);
          setLoading(false);
          return;
        }
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      setResults((data || []).filter(isPublished));

      toast({
        title: "Recherche effectuée",
        reaction: 'recherche',
        description: `${data?.length || 0} document(s) trouvé(s)`,
      });
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Erreur de recherche",
        description: "Impossible d'effectuer la recherche",
        variant: "destructive",
      });
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResults([]);
    setSearched(false);
  };

  return {
    results,
    loading,
    searched,
    search,
    reset,
  };
};
