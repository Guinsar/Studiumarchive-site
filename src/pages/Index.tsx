import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, MessageCircle, Search, Upload } from 'lucide-react';
import { Header } from '@/components/Header';
import { HomeSection } from '@/components/HomeSection';
import { SubmissionForm } from '@/components/SubmissionForm';
import { SearchSection } from '@/components/SearchSection';
import { DocumentLibrary } from '@/components/DocumentLibrary';
import { ConversationSection } from '@/components/ConversationSection';
import { MemberGate } from '@/components/MemberGate';

const TABS = [
  { id: 'library', label: 'Bibliothèque', icon: BookOpen, color: 'bg-[#1d4ed8]' },
  { id: 'submit', label: 'Déposer un travail', icon: Upload, color: 'bg-[#c2410c]' },
  { id: 'search', label: 'Recherche avancée', icon: Search, color: 'bg-[#6d28d9]' },
  { id: 'conversations', label: 'Conversations', icon: MessageCircle, color: 'bg-[#047857]' },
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
      {TABS.map(({ id, label, icon: Icon, color }) => (
        <Link
          key={id}
          to={`/?tab=${id}`}
          aria-current={activeTab === id ? 'page' : undefined}
          className={`flex items-center gap-2.5 rounded-2xl p-2 pr-3 text-left text-sm font-semibold leading-tight transition-colors sm:text-base md:pr-5 ${
            activeTab === id ? `${color} text-white` : 'bg-white text-academic-navy hover:bg-blue-50'
          }`}
        >
          <span className={`shrink-0 rounded-xl p-2 text-white ${color}`}>
            <Icon className="h-5 w-5" />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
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
              {activeTab === 'search' && <SearchSection />}
              {activeTab === 'conversations' && <ConversationSection />}
            </MemberGate>
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
