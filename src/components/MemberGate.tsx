import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

interface MemberGateProps {
  message?: string;
  children: React.ReactNode;
}

export const MemberGate = ({
  message = 'Les travaux et les échanges sont réservés aux membres validés. Connectez-vous ou créez un compte pour demander votre accès.',
  children,
}: MemberGateProps) => {
  const { user, loading } = useAuth();

  if (loading) return <p className="text-center py-12 text-academic-slate">Chargement...</p>;
  if (user) return <>{children}</>;

  return (
    <div className="max-w-xl mx-auto text-center py-12 px-6 rounded-xl bg-white/90 shadow-lg">
      <Lock className="h-10 w-10 text-academic-blue mx-auto mb-4" />
      <h2 className="text-xl font-semibold text-academic-navy mb-2">Accès réservé aux membres</h2>
      <p className="text-academic-slate mb-6">{message}</p>
      <Button asChild className="bg-academic-blue hover:bg-blue-700 text-white">
        <Link to="/auth">Se connecter ou s'inscrire</Link>
      </Button>
    </div>
  );
};
