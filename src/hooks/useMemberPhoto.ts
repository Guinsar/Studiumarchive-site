import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { safePhoto } from '@/lib/photo';

type Waiting = { resolve: (photo: string | null) => void; reject: (error: unknown) => void };
let waiting = new Map<string, Waiting[]>();

/** Réunit les photos demandées au même moment en une seule requête. */
const loadPhoto = (id: string) =>
  new Promise<string | null>((resolve, reject) => {
    if (waiting.size === 0) {
      setTimeout(async () => {
        const batch = waiting;
        waiting = new Map();
        const { data, error } = await supabase
          .from('public_profiles')
          .select('id, avatar_url')
          .in('id', [...batch.keys()]);
        const photos = new Map((data ?? []).map((profile) => [profile.id, profile.avatar_url]));
        batch.forEach((list, key) =>
          list.forEach((item) => (error ? item.reject(error) : item.resolve(safePhoto(photos.get(key)) ?? null))));
      }, 10);
    }
    waiting.set(id, [...(waiting.get(id) ?? []), { resolve, reject }]);
  });

export const useMemberPhoto = (id: string) =>
  useQuery({
    queryKey: ['member-photo', id],
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: () => loadPhoto(id),
  }).data ?? undefined;
