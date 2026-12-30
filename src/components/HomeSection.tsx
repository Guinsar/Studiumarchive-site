import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, Heart, MessageCircle, ShieldCheck } from 'lucide-react';
import { BookPile, type PileBook } from '@/components/BookPile';
import { useAuth } from '@/hooks/useAuth';
import { useMemberNames } from '@/hooks/useMemberNames';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { supabase } from '@/integrations/supabase/client';

// Affichée aux visiteurs et tant que rien n'est publié : des genres de travaux, jamais de faux documents.
const KINDS: PileBook[] = ['Mémoires', 'Exposés', 'Dissertations', "Commentaires d'arrêt", 'Cas pratiques'].map(
  (title) => ({ key: title, title, to: '' }),
);

const STEPS = [
  { title: 'Créez votre compte', text: "Un responsable du site vérifie qui vous êtes, puis ouvre l'accès." },
  { title: 'Lisez et échangez', text: 'Cherchez un travail, notez-le, posez une question dans les conversations.' },
  { title: 'Déposez le vôtre', text: "Votre PDF est relu avant d'être publié. Vous pouvez le modifier ou le retirer." },
];

const primary = 'rounded-lg bg-academic-blue px-6 py-3 text-center font-medium text-white hover:bg-blue-700 transition-colors dark:text-slate-900 dark:hover:text-white';
const secondary =
  'rounded-lg border border-academic-blue px-6 py-3 text-center font-medium text-academic-blue hover:bg-blue-50 transition-colors';

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

export const HomeSection = ({ navigation }: { navigation: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const { isApproved, loading: membershipLoading } = useMembershipStatus();

  const { data } = useQuery({
    queryKey: ['home', user?.id],
    enabled: !!user && isApproved,
    queryFn: async () => {
      const published = () =>
        supabase.from('documents').select('id, title, user_id, level, views_count').eq('status', 'published');
      const [recent, popular, conversations] = await Promise.all([
        published().order('created_at', { ascending: false }).limit(6),
        published().gt('views_count', 0).order('views_count', { ascending: false }).limit(5),
        supabase
          .from('conversations')
          .select('id, title, user_id, replies_count, likes_count')
          .order('updated_at', { ascending: false })
          .limit(5),
      ]);
      const error = recent.error || popular.error || conversations.error;
      if (error) throw error;
      return { recent: recent.data!, popular: popular.data!, conversations: conversations.data! };
    },
  });

  const recent = data?.recent ?? [];
  const popular = data?.popular ?? [];
  const conversations = data?.conversations ?? [];
  const nameOf = useMemberNames([...recent, ...popular, ...conversations].map((item) => item.user_id));

  const books: PileBook[] = recent.length
    ? recent.map((doc) => ({
        key: doc.id,
        title: doc.title,
        detail: `${nameOf(doc.user_id)}, ${doc.level}`,
        to: `/document/${doc.id}`,
      }))
    : KINDS.map((kind) => ({ ...kind, to: user ? '/?tab=submit' : '/auth' }));

  return (
    <div className="space-y-14">
      <section className="grid items-center gap-10 pt-4 md:grid-cols-2 md:pt-10">
        <div>
          <h1 className="font-display text-4xl font-semibold leading-tight text-academic-navy text-balance sm:text-5xl sm:leading-tight">
            Les travaux de droit méritent mieux qu'un tiroir
          </h1>
          <p className="mt-5 max-w-prose text-lg leading-relaxed text-academic-slate">
            Mémoires, exposés, dissertations : StudiumArchive rassemble ce que les étudiants en droit ont écrit, pour
            que les suivants puissent le lire, le citer et en discuter.
          </p>
          {!authLoading && (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={user ? '/?tab=submit' : '/auth'} className={primary}>
                {user ? 'Déposer un travail' : "S'inscrire ou se connecter"}
              </Link>
              <Link to={user ? '/?tab=library' : '/a-propos'} className={secondary}>
                {user ? 'Parcourir la bibliothèque' : 'À propos du projet'}
              </Link>
            </div>
          )}
        </div>
        <div className="min-w-0">
          {recent.length > 0 && <h2 className="mb-3 font-semibold text-academic-navy">Derniers travaux publiés</h2>}
          {data && recent.length === 0 && (
            <p className="mb-3 text-academic-slate">Aucun travail publié pour l'instant. Déposez le premier.</p>
          )}
          <BookPile books={books} />
        </div>
      </section>

      {user && navigation}

      {user && !membershipLoading && !isApproved && (
        <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-academic-blue" />
          <p className="text-academic-slate">
            Votre compte attend sa validation. Vous pouvez déjà déposer un travail ; la bibliothèque et les
            conversations s'ouvriront dès qu'un responsable aura validé votre accès.
          </p>
        </div>
      )}

      {(popular.length > 0 || conversations.length > 0) && (
        <div className="grid gap-12 md:grid-cols-2">
          {popular.length > 0 && (
            <section>
              <h2 className="font-display text-2xl font-semibold text-academic-navy">Les plus consultés</h2>
              <ol className="mt-4 divide-y divide-border border-y">
                {popular.map((doc) => (
                  <li key={doc.id} className="py-3">
                    <Link to={`/document/${doc.id}`} className="font-medium text-academic-navy hover:underline">
                      {doc.title}
                    </Link>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-academic-slate">
                      <Link to={`/auteur/${doc.user_id}`} className="hover:underline">{nameOf(doc.user_id)}</Link>
                      <span className="flex items-center gap-1">
                        <Eye className="h-4 w-4" /> {plural(doc.views_count ?? 0, 'lecture')}
                      </span>
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {conversations.length > 0 && (
            <section>
              <h2 className="font-display text-2xl font-semibold text-academic-navy">Discussions en cours</h2>
              <ul className="mt-4 divide-y divide-border border-y">
                {conversations.map((conversation) => (
                  <li key={conversation.id} className="py-3">
                    <Link
                      to={`/?tab=conversations&conversation=${conversation.id}`}
                      className="font-medium text-academic-navy hover:underline"
                    >
                      {conversation.title}
                    </Link>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-academic-slate">
                      <span>{nameOf(conversation.user_id)}</span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-4 w-4" /> {plural(conversation.replies_count ?? 0, 'réponse')}
                      </span>
                      {(conversation.likes_count ?? 0) > 0 && (
                        <span className="flex items-center gap-1">
                          <Heart className="h-4 w-4" /> {conversation.likes_count}
                        </span>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {!authLoading && !user && (
        <section>
          <h2 className="font-display text-2xl font-semibold text-academic-navy">Comment ça marche</h2>
          <ol className="mt-6 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t-4 border-academic-gold pt-4">
                <h3 className="font-semibold text-academic-navy">{index + 1}. {step.title}</h3>
                <p className="mt-2 text-academic-slate">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
};
