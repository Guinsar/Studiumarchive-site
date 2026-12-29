import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';

export const StatsSection = () => {
  const { user } = useAuth();

  return (
    <section className="mt-20 text-center animate-fade-in">
      <Card className="max-w-3xl mx-auto shadow-lg border-0 bg-gradient-to-r from-academic-blue/5 to-indigo-600/5 backdrop-blur-sm">
        <CardContent className="py-8">
          <h2 className="text-2xl font-bold text-academic-navy mb-4">
            Rejoignez la communauté académique
          </h2>
          <p className="text-academic-slate mb-6 max-w-2xl mx-auto">
            Contribuez à l'enrichissement des connaissances en partageant vos travaux
            et en découvrant ceux de vos pairs. Ensemble, construisons une bibliothèque
            académique de référence.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to={user ? '/?tab=submit' : '/auth'}
              className="px-6 py-3 bg-academic-blue text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              Commencer maintenant
            </Link>
            <Link
              to="/a-propos"
              className="px-6 py-3 border border-academic-blue text-academic-blue rounded-lg font-medium hover:bg-blue-50 transition-colors"
            >
              En savoir plus
            </Link>
          </div>
        </CardContent>
      </Card>
    </section>
  );
};
