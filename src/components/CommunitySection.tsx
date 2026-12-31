import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MemberAvatar } from '@/components/MemberAvatar';
import { useMemberNames } from '@/hooks/useMemberNames';
import { supabase } from '@/integrations/supabase/client';

/** Question de la semaine et demandes ouvertes, pour l'accueil des membres. */
export const CommunitySection = () => {
  const { data } = useQuery({
    queryKey: ['home-community'],
    queryFn: async () => {
      const [question, requests] = await Promise.all([
        supabase.from('conversations').select('*').not('pinned_at', 'is', null).limit(1).maybeSingle(),
        supabase
          .from('document_requests')
          .select('id, title, user_id')
          .eq('status', 'open')
          .order('created_at', { ascending: false })
          .limit(3),
      ]);
      return { question: question.data, requests: requests.data ?? [] };
    },
  });
  const question = data?.question;
  const requests = data?.requests ?? [];
  const nameOf = useMemberNames(requests.map((request) => request.user_id));
  if (!data) return null;

  return (
    <div className={`grid gap-6 ${question ? 'lg:grid-cols-[1.4fr_1fr]' : ''}`}>
      {question && (
        <section style={{ '--pli-couleur': '#1e2a5e' } as React.CSSProperties} className="flex flex-col items-start forme-pli bg-[#ffc93c] p-6 text-[#1e2a5e] sm:p-8">
          <h2 className="font-sans text-base font-semibold">La question de la semaine</h2>
          <p className="mt-3 break-words font-display text-2xl font-bold leading-snug sm:text-3xl sm:leading-snug">{question.title}</p>
          {question.description && <p className="mt-3 line-clamp-3 max-w-prose">{question.description}</p>}
          <Link
            to={`/?tab=conversations&conversation=${question.id}`}
            className="forme-marque mt-6 bg-[#1e2a5e] py-3 pl-6 font-semibold text-white transition-colors hover:bg-[#31418a]"
          >
            Donner mon avis
          </Link>
          {(question.replies_count ?? 0) > 0 && (
            <p className="mt-3 text-sm">
              {question.replies_count} {question.replies_count! > 1 ? 'réponses' : 'réponse'} pour l'instant
            </p>
          )}
        </section>
      )}
      <section className="forme-cadre bg-white p-6 sm:p-8">
        <h2 className="text-2xl text-academic-navy">Ils cherchent un travail</h2>
        {requests.length > 0 ? (
          <ul className="mt-4 space-y-4">
            {requests.map((request) => (
              <li key={request.id} className="flex gap-3">
                <MemberAvatar id={request.user_id} name={nameOf(request.user_id)} />
                <div className="min-w-0">
                  <p className="break-words font-medium text-academic-navy">{request.title}</p>
                  <Link to={`/?tab=submit&demande=${request.id}`} className="text-sm font-semibold text-[#c2410c] hover:underline dark:text-orange-400">
                    J'ai ce travail
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-academic-slate">Il vous manque un exposé, un mémoire, un commentaire d'arrêt ? Demandez-le aux autres.</p>
        )}
        <Link to="/?tab=requests" className="mt-5 inline-block font-semibold text-academic-blue hover:underline">
          {requests.length > 0 ? 'Voir toutes les demandes' : 'Faire une demande'}
        </Link>
      </section>
    </div>
  );
};
