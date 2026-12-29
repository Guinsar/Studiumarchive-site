import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const ResetPassword = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'checking' | 'ready' | 'invalid'>('checking');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = 'Nouveau mot de passe | StudiumArchive';
    const linkError = /error(_code)?=/.test(window.location.hash + window.location.search);
    // Le lien reçu par e-mail ouvre une session temporaire ; sans elle, il est invalide ou expiré.
    supabase.auth.getSession().then(({ data }) => {
      setStatus(data.session && !linkError ? 'ready' : 'invalid');
    });
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 6) {
      toast({ title: 'Mot de passe trop court', description: 'Utilisez au moins 6 caractères.', variant: 'destructive' });
      return;
    }
    if (password !== confirmation) {
      toast({ title: 'Les deux mots de passe sont différents', variant: 'destructive' });
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      toast({
        title: 'Modification impossible',
        description: error.code === 'same_password'
          ? "Choisissez un mot de passe différent de l'ancien."
          : "Le mot de passe n'a pas été modifié. Demandez un nouveau lien si le problème continue.",
        variant: 'destructive',
      });
      return;
    }
    toast({ title: 'Mot de passe modifié' });
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl text-academic-navy">Nouveau mot de passe</CardTitle>
        </CardHeader>
        <CardContent>
          {status === 'checking' && <p className="text-academic-slate">Vérification du lien...</p>}
          {status === 'invalid' && (
            <div className="space-y-4">
              <p className="text-academic-slate">Ce lien est invalide ou a expiré. Demandez-en un nouveau.</p>
              <Button asChild className="w-full"><Link to="/auth">Retour à la connexion</Link></Button>
            </div>
          )}
          {status === 'ready' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">Nouveau mot de passe</Label>
                <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmez le mot de passe</Label>
                <Input id="confirm-password" type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
