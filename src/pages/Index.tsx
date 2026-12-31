import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, HandHelping, MessageCircle, Scale, Search, Upload } from 'lucide-react';
import { Header } from '@/components/Header';
import { HomeSection } from '@/components/HomeSection';
import { SubmissionForm } from '@/components/SubmissionForm';
import { RequestsSection } from '@/components/RequestsSection';
import { SearchSection } from '@/components/SearchSection';
import { DocumentLibrary } from '@/components/DocumentLibrary';
import { ConversationSection } from '@/components/ConversationSection';
import { TrialSection } from '@/components/trial/TrialSection';
import { MemberGate } from '@/components/MemberGate';

const TABS = [
  { id: 'library', label: 'Bibliothèque', icon: BookOpen },
  { id: 'submit', label: 'Déposer un travail', icon: Upload },
  { id: 'requests', label: 'Je cherche…', icon: HandHelping },
  { id: 'search', label: 'Recherche avancée', icon: Search },
  { id: 'conversations', label: 'Conversations', icon: MessageCircle },
  { id: 'trial', label: 'Le procès', icon: Scale },
];
const LIBRARY_FILTERS = ['search', 'domaine', 'niveau'];

const Index = () => {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab');
  // Sans onglet, on affiche l'accueil, sauf pour un ancien lien vers une recherche.
  const wantsLibrary = !!tab || LIBRARY_FILTERS.some((name) => searchParams.has(name));
  const activeTab = TABS.some(({ id }) => id === tab) ? tab : wantsLibrary ? 'library' : null;

  const navigation = (
    <nav aria-label="Rubriques" className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-3">
      {TABS.map(({ id, label, icon: Icon }) => (
        <Link
          key={id}
          to={`/?tab=${id}`}
          aria-current={activeTab === id ? 'page' : undefined}
          className={`forme-feuille flex items-center gap-3 px-3 py-3 text-left text-sm font-semibold leading-tight transition-colors sm:text-base md:px-5 ${
            activeTab === id ? 'bg-[#1e2a5e] text-white' : 'bg-white text-academic-navy hover:bg-[#fff3cf] dark:hover:text-[#1e2a5e]'
          }`}
        >
          <Icon className={`h-5 w-5 shrink-0 ${activeTab === id ? 'text-[#ffc93c]' : 'text-academic-blue'}`} />
          {label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-page">
      <Header />

      <main>
        {activeTab === null ? (
          <HomeSection navigation={navigation} />
        ) : (
          <div className="container mx-auto px-4 pb-16 pt-8">
            <div className="mb-8">{navigation}</div>
            <MemberGate
              message={activeTab === 'submit'
                ? 'Connectez-vous ou créez un compte pour déposer un travail.'
                : undefined}
            >
              {activeTab === 'library' && <DocumentLibrary />}
              {activeTab === 'submit' && <SubmissionForm />}
              {activeTab === 'requests' && <RequestsSection />}
              {activeTab === 'search' && <SearchSection />}
              {activeTab === 'conversations' && <ConversationSection />}
              {activeTab === 'trial' && <TrialSection />}
            </MemberGate>
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
