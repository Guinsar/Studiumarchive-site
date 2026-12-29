
import { useSearchParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { HeroSection } from '@/components/HeroSection';
import { SubmissionForm } from '@/components/SubmissionForm';
import { SearchSection } from '@/components/SearchSection';
import { DocumentLibrary } from '@/components/DocumentLibrary';
import { StatsSection } from '@/components/StatsSection';
import { ConversationSection } from '@/components/ConversationSection';
import { MemberGate } from '@/components/MemberGate';

const TABS = ['library', 'submit', 'search', 'conversations'];

const Index = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab');
  const activeTab = tab && TABS.includes(tab) ? tab : 'library';

  const changeTab = (next: string) => setSearchParams({ tab: next });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <HeroSection />
        
        <div className="mt-12">
          <div className="flex flex-wrap gap-4 mb-8 justify-center">
            <button
              onClick={() => changeTab('library')}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                activeTab === 'library'
                  ? 'bg-academic-blue text-white shadow-lg'
                  : 'bg-white text-academic-blue hover:bg-blue-50 border border-academic-blue'
              }`}
            >
              Bibliothèque
            </button>
            <button
              onClick={() => changeTab('submit')}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                activeTab === 'submit'
                  ? 'bg-academic-gold text-white shadow-lg'
                  : 'bg-white text-academic-gold hover:bg-yellow-50 border border-academic-gold'
              }`}
            >
              Soumettre un travail
            </button>
            <button
              onClick={() => changeTab('search')}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                activeTab === 'search'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-white text-indigo-600 hover:bg-indigo-50 border border-indigo-600'
              }`}
            >
              Recherche avancée
            </button>
            <button
              onClick={() => changeTab('conversations')}
              className={`px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                activeTab === 'conversations'
                  ? 'bg-green-600 text-white shadow-lg'
                  : 'bg-white text-green-600 hover:bg-green-50 border border-green-600'
              }`}
            >
              Conversations
            </button>
          </div>

          <div className="animate-fade-in">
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
        </div>

        <StatsSection />
      </main>
    </div>
  );
};

export default Index;
