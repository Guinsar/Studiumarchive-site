import { PageBand } from '@/components/PageBand';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DOMAINS } from '@/lib/domains';

const About = () => {
  useEffect(() => {
    document.title = 'À propos | StudiumArchive';
  }, []);

  return (
    <div className="min-h-screen bg-page">
      <Header />
      <PageBand title="À propos de StudiumArchive" width="max-w-3xl" />
      <main className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
        <p className="text-academic-slate">
          StudiumArchive rassemble les travaux académiques des étudiants en une bibliographie commune,
          consultable par les membres validés. Chaque document est classé par type, domaine, niveau, établissement et année,
          puis enrichi par les notes et commentaires de la communauté.
        </p>

        <Card className="border-0 bg-white">
          <CardHeader>
            <h2 className="text-xl text-academic-navy">Comment ça marche</h2>
          </CardHeader>
          <CardContent className="space-y-3 text-academic-slate">
            <p><strong>1. Déposer.</strong> Chaque étudiant partage son travail en PDF avec ses informations.</p>
            <p><strong>2. Trouver.</strong> La recherche avancée filtre par domaine, niveau, établissement, année et note.</p>
            <p><strong>3. Évaluer.</strong> La communauté note et commente pour faire ressortir les meilleures références.</p>
            <p><strong>4. Certifier.</strong> Les intervenants habilités certifient les travaux authentiques.</p>
            <p><strong>5. Citer.</strong> Les mémoires et les thèses ont une citation APA et BibTeX, exportable en bibliographie. Les autres travaux servent d'aide : vérifiez leurs sources et citez-les directement.</p>
          </CardContent>
        </Card>

        <Card className="border-0 bg-white">
          <CardHeader>
            <h2 className="text-xl text-academic-navy">Les domaines couverts</h2>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {DOMAINS.map((d) => (
              <Link
                key={d.slug}
                to={`/domaine/${d.slug}`}
                className="px-3 py-1 rounded-full bg-academic-blue/10 text-academic-blue hover:bg-academic-blue/20 transition-colors"
              >
                {d.name}
              </Link>
            ))}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default About;
