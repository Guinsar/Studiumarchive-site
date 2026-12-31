import { usePhrase } from '@/hooks/usePhrase';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, Heart, MessageCircle, ShieldCheck } from 'lucide-react';
import { AdminReminder } from '@/components/AdminReminder';
import { TrialBanner } from '@/components/trial/TrialBanner';
import { Adage } from '@/components/Adage';
import { BookPile, type PileBook } from '@/components/BookPile';
import { CommunitySection } from '@/components/CommunitySection';
import { MemberAvatar } from '@/components/MemberAvatar';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useMemberNames } from '@/hooks/useMemberNames';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { libraryUrlForTag } from '@/lib/tags';
import { supabase } from '@/integrations/supabase/client';

// Affichée aux visiteurs et tant que rien n'est publié : des genres de travaux, jamais de faux documents.
const KINDS: PileBook[] = ['Mémoires', 'Exposés', 'Dissertations', "Commentaires d'arrêt", 'Cas pratiques'].map(
  (title) => ({ key: title, title, to: '' }),
);

const SUBJECTS = [
  { label: 'Droit administratif', search: 'administrati', color: '#1d4ed8' },
  { label: 'Droit constitutionnel', search: 'constitution', color: '#be123c' },
  { label: 'Droit pénal', search: 'pénal', color: '#6d28d9' },
  { label: 'Droit civil', search: 'civil', color: '#047857' },
  { label: 'Droit fiscal', search: 'fiscal', color: '#c2410c' },
  { label: 'Droit des affaires', search: 'affaires', color: '#0f766e' },
  { label: 'OHADA', search: 'ohada', color: '#9d174d' },
  { label: 'Droit international', search: 'international', color: '#1e2a5e' },
];

const STEPS = [
  { title: 'Créez votre compte', text: "Un responsable du site vérifie qui vous êtes, puis ouvre l'accès." },
  { title: 'Lisez et échangez', text: 'Cherchez un travail, notez-le, posez une question dans les conversations.' },
  { title: 'Déposez le vôtre', text: "Votre PDF est relu avant d'être publié. Vous pouvez le modifier ou le retirer." },
];

const primary = cn(buttonVariants(), 'h-auto px-7 py-3.5 text-base font-semibold');
const secondary = cn(buttonVariants({ variant: 'outline' }), 'h-auto px-7 py-3 text-base font-semibold dark:border-[#1e2a5e] dark:text-[#1e2a5e]');

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

export const HomeSection = ({ navigation }: { navigation: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const heroTitle = usePhrase('heroTitle');
  const heroText = usePhrase('heroText');
  const subjectsTitle = usePhrase('subjects');
  const emptyPile = usePhrase('emptyPile');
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
    <div>
      <div className="bg-[#ffc93c] text-[#1e2a5e]">
        <section className="container mx-auto grid items-center gap-10 px-4 py-10 md:grid-cols-2 md:py-14">
          <div>
            {/* À retirer le jour de l'ouverture, avec le noindex de index.html et de vercel.json. */}
            <p className="forme-etiquette mb-4 w-fit bg-[#1e2a5e] py-1.5 pr-4 text-sm font-medium text-white">
              Version d'essai, sur invitation
            </p>
            <h1 className="font-display text-4xl leading-tight text-balance sm:text-5xl sm:leading-tight lg:text-6xl lg:leading-tight">
              {heroTitle}
            </h1>
            <p className="mt-5 max-w-prose text-lg leading-relaxed">
              {heroText}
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
          <BookPile books={books} />
          {recent.length > 0 && <h2 className="mt-3">Derniers travaux publiés</h2>}
          {data && recent.length === 0 && (
            <p className="mt-3 font-semibold">{emptyPile}</p>
          )}
        </div>
        </section>
        <div aria-hidden="true" className="h-12 bg-[url('/motif.svg')] bg-[length:96px_48px]" />
      </div>

      <div className="container mx-auto space-y-14 px-4 py-12">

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

      <AdminReminder />

      {user && isApproved && <TrialBanner />}

      {user && isApproved && <CommunitySection />}

      {user && isApproved && (
        <section>
          <h2 className="font-display text-2xl text-academic-navy">{subjectsTitle}</h2>
          <ul className="mt-5 flex flex-wrap gap-3">
            {SUBJECTS.map((subject) => (
              <li key={subject.label}>
                <Link
                  to={libraryUrlForTag(subject.search)}
                  style={{ '--trou': subject.color } as React.CSSProperties}
                  className="forme-etiquette block bg-white py-2.5 pr-5 font-semibold text-academic-navy transition-colors hover:bg-[#ffc93c] hover:text-[#1e2a5e]"
                >
                  {subject.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(popular.length > 0 || conversations.length > 0) && (
        <div className="grid gap-12 md:grid-cols-2">
          {popular.length > 0 && (
            <section>
              <h2 className="font-display text-2xl text-academic-navy">Les plus consultés</h2>
              <ol className="mt-4 space-y-3">
                {popular.map((doc) => (
                  <li key={doc.id} className="flex gap-3 forme-fiche bg-white p-4">
                    <MemberAvatar id={doc.user_id} name={nameOf(doc.user_id)} />
                    <div className="min-w-0">
                    <Link to={`/document/${doc.id}`} className="font-medium text-academic-navy hover:underline">
                      {doc.title}
                    </Link>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-academic-slate">
                      <Link to={`/auteur/${doc.user_id}`} className="hover:underline">{nameOf(doc.user_id)}</Link>
                      <span className="flex items-center gap-1">
                        <Eye className="h-4 w-4" /> {plural(doc.views_count ?? 0, 'lecture')}
                      </span>
                    </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {conversations.length > 0 && (
            <section>
              <h2 className="font-display text-2xl text-academic-navy">Ça discute en ce moment</h2>
              <ul className="mt-4 space-y-3">
                {conversations.map((conversation) => (
                  <li key={conversation.id} className="flex gap-3 forme-fiche bg-white p-4">
                    <MemberAvatar id={conversation.user_id} name={nameOf(conversation.user_id)} />
                    <div className="min-w-0">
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
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {!authLoading && !user && (
        <section>
          <h2 className="font-display text-2xl text-academic-navy">Comment ça marche</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="inline-block rounded-t-lg bg-[#ffc93c] px-5 py-1 font-display text-2xl font-bold text-[#1e2a5e]" style={{ marginLeft: `${index * 2.5}rem` }}>
                  {index + 1}
                </span>
                <div className="rounded-b-lg border-t-4 border-[#ffc93c] bg-white p-6">
                  <h3 className="text-lg font-semibold text-academic-navy">{step.title}</h3>
                  <p className="mt-1 text-academic-slate">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <Adage />
      </div>
    </div>
  );
};
