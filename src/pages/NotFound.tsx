import { Bonhomme } from '@/components/bonhommes/Bonhomme';
import { usePhrase } from '@/hooks/usePhrase';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { PageBand } from '@/components/PageBand';

const NotFound = () => {
  const title = usePhrase('notFound');
  useEffect(() => {
    document.title = 'Page introuvable | StudiumArchive';
  }, []);

  return (
    <div className="min-h-screen bg-page">
      <Header />
      <PageBand title={title}>
        <p>L'adresse est peut-être incomplète, ou la page a été retirée.</p>
      </PageBand>
      <main className="container mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-10">
        <Bonhomme nom="nina" base="cherche" className="mr-14 h-44" />
        <Link to="/" className="forme-marque bg-[#1e2a5e] py-3 pl-7 font-semibold text-white hover:bg-[#31418a]">
          Retour à l'accueil
        </Link>
        <Link to="/?tab=library" className="forme-feuille bg-white px-7 py-3 font-semibold text-academic-navy hover:bg-blue-50">
          Voir la bibliothèque
        </Link>
      </main>
    </div>
  );
};

export default NotFound;
