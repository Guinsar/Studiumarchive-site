
import { Book, Users, Search } from 'lucide-react';

export const HeroSection = () => {
  return (
    <section className="text-center py-16 animate-fade-in">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-academic-navy mb-6">
          Centralisez vos
          <span className="bg-gradient-to-r from-academic-blue to-indigo-600 bg-clip-text text-transparent">
            {" "}travaux académiques
          </span>
        </h1>
        
        <p className="text-xl text-academic-slate mb-12 max-w-3xl mx-auto leading-relaxed">
          Créez une bibliothèque collaborative de travaux étudiants. Soumettez, recherchez et 
          évaluez des documents académiques pour enrichir les connaissances de votre communauté universitaire.
        </p>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="group p-6 bg-white/70 backdrop-blur-sm rounded-xl border border-slate-200 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
            <div className="p-3 bg-academic-blue/10 rounded-lg w-fit mx-auto mb-4">
              <Book className="h-8 w-8 text-academic-blue" />
            </div>
            <h3 className="text-xl font-semibold text-academic-navy mb-2">Soumission facile</h3>
            <p className="text-academic-slate">
              Interface intuitive pour soumettre vos travaux avec métadonnées complètes
            </p>
          </div>

          <div className="group p-6 bg-white/70 backdrop-blur-sm rounded-xl border border-slate-200 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
            <div className="p-3 bg-academic-gold/10 rounded-lg w-fit mx-auto mb-4">
              <Search className="h-8 w-8 text-academic-gold" />
            </div>
            <h3 className="text-xl font-semibold text-academic-navy mb-2">Recherche avancée</h3>
            <p className="text-academic-slate">
              Trouvez rapidement les documents par auteur, établissement, domaine et année
            </p>
          </div>

          <div className="group p-6 bg-white/70 backdrop-blur-sm rounded-xl border border-slate-200 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
            <div className="p-3 bg-indigo-600/10 rounded-lg w-fit mx-auto mb-4">
              <Users className="h-8 w-8 text-indigo-600" />
            </div>
            <h3 className="text-xl font-semibold text-academic-navy mb-2">Notation collaborative</h3>
            <p className="text-academic-slate">
              Système d'évaluation communautaire pour assurer la qualité des références
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
