import { Link, useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { HomeSection } from '@/components/HomeSection';
import { SubmissionForm } from '@/components/SubmissionForm';
import { SearchSection } from '@/components/SearchSection';
import { DocumentLibrary } from '@/components/DocumentLibrary';
import { ConversationSection } from '@/components/ConversationSection';
import { MemberGate } from '@/components/MemberGate';

const TABS = [
  { id: 'library', label: 'Bibliothèque' },
  { id: 'submit', label: 'Déposer un travail' },
  { id: 'search', label: 'Recherche avancée' },
  { id: 'conversations', label: 'Conversations' },
];
const LIBRARY_FILTERS = ['search', 'domaine', 'niveau'];

const Index = () => {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab');
  // Sans onglet, on affiche l'accueil, sauf pour un ancien lien vers une recherche.
  const wantsLibrary = !!tab || LIBRARY_FILTERS.some((name) => searchParams.has(name));
  const activeTab = TABS.some(({ id }) => id === tab) ? tab : wantsLibrary ? 'library' : null;

  const navigation = (
    <nav aria-label="Rubriques" className="grid grid-cols-2 gap-2 md:flex md:gap-3">
      {TABS.map(({ id, label }) => (
        <Link
          key={id}
          to={`/?tab=${id}`}
          aria-current={activeTab === id ? 'page' : undefined}
          className={`rounded-lg border border-academic-blue px-3 py-2.5 text-center text-sm font-medium transition-colors sm:text-base md:px-5 ${
            activeTab === id ? 'bg-academic-blue text-white dark:text-slate-900' : 'bg-white text-academic-blue hover:bg-blue-50'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Header />

      <main className="container mx-auto px-4 pb-16 pt-8">
        {activeTab === null ? (
          <HomeSection navigation={navigation} />
        ) : (
          <>
            <div className="mb-8">{navigation}</div>
            <MemberGate
              message={activeTab === 'submit'
                ? 'Connectez-vous ou créez un compte pour déposer un travail.'
                : undefined}
            >
              {activeTab === 'library' && <DocumentLibrary />}
              {activeTab === 'submit' && <SubmissionForm />}
              {activeTab === 'search' && <SearchSection />}
              {activeTab === 'conversations' && <ConversationSection />}
            </MemberGate>
          </>
        )}
      </main>
    </div>
  );
};

export default Index;
