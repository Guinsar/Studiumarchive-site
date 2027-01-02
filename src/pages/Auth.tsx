import { Bonhomme } from '@/components/bonhommes/Bonhomme';
import { usePhrase } from '@/hooks/usePhrase';
import { DeskObjects } from '@/components/DeskObjects';
import { MotifStrip } from '@/components/PageBand';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { z } from 'zod';

const emailSchema = z.string().email("Email invalide");
const passwordSchema = z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères");
const nameSchema = z.string().min(2, "Le nom doit contenir au moins 2 caractères");

const Auth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const title = usePhrase('auth');
  const [loading, setLoading] = useState(false);
  
  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Mot de passe oublié
  const [forgotOpen, setForgotOpen] = useState(false);

  // Signup form
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [acceptsRules, setAcceptsRules] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate('/');
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate('/');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      emailSchema.parse(loginEmail);
      passwordSchema.parse(loginPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Erreur de validation",
          description: error.errors[0].message,
          variant: "destructive",
        });
        return;
      }
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: loginPassword,
    });

    setLoading(false);

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        toast({
          title: "Erreur de connexion",
          description: "Email ou mot de passe incorrect",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erreur",
          description: error.message,
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Connexion réussie",
        reaction: 'connexion',
        description: "Bienvenue !",
      });
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(loginEmail.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) console.error('Error requesting password reset:', error);
    // Même message dans tous les cas, pour ne pas révéler quelles adresses ont un compte.
    toast({
      title: 'Demande enregistrée',
      description: 'Si un compte existe avec cette adresse, un lien va vous être envoyé. Vérifiez aussi vos spams.',
    });
    setForgotOpen(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      emailSchema.parse(signupEmail);
      passwordSchema.parse(signupPassword);
      nameSchema.parse(signupName);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Erreur de validation",
          description: error.errors[0].message,
          variant: "destructive",
        });
        return;
      }
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: signupEmail,
      password: signupPassword,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: signupName,
          rules_accepted_at: new Date().toISOString(),
        }
      }
    });

    setLoading(false);

    if (error) {
      if (error.message.includes('User already registered')) {
        toast({
          title: "Erreur d'inscription",
          description: "Un compte existe déjà avec cet email",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erreur",
          description: error.message,
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Inscription réussie",
        description: data.session
          ? "Votre compte a été créé. Un administrateur doit maintenant le valider."
          : "Votre compte a été créé. Confirmez votre adresse e-mail avant de vous connecter.",
      });
    }
  };

  return (
    <div className="grid min-h-screen grid-rows-[auto_1fr] bg-page md:grid-cols-2 md:grid-rows-1">
      <div className="flex flex-col bg-[#ffc93c] text-[#1e2a5e]">
        <Link to="/" className="flex items-center gap-3 p-4 font-display text-xl font-semibold md:p-8">
          <img src="/icons/icon.svg" alt="" className="h-10 w-10 rounded-lg" />
          StudiumArchive
        </Link>
        <div className="hidden flex-1 flex-col justify-center px-8 md:flex lg:px-16">
          <h1 className="text-4xl leading-tight text-balance lg:text-5xl lg:leading-tight">
            {title}
          </h1>
          <p className="mt-4 max-w-prose text-lg">
            Une fois votre compte validé, vous pourrez lire, déposer et discuter avec les autres étudiants.
          </p>
          <div className="relative mt-12">
            <DeskObjects className="h-28" />
            <span className="absolute bottom-0 right-4 lg:right-16"><Bonhomme nom="maitre" className="block h-36" /></span>
          </div>
          <div aria-hidden="true" className="h-3 bg-[#1e2a5e]" />
        </div>
        <MotifStrip className="h-6 bg-[length:48px_24px] md:mt-12 md:h-12 md:bg-[length:96px_48px]" />
      </div>
      <main className="flex items-start justify-center p-4 pt-24 md:items-center">
      <div className="relative w-full max-w-md">
      <span className="absolute -top-[4.6rem] left-8 z-10"><Bonhomme nom="awa" assis className="block h-24" /></span>
      <Card className="border-0">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="font-display text-2xl font-bold text-academic-navy">Content de vous voir</CardTitle>
          <CardDescription>Connectez-vous, ou créez votre compte en une minute.</CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Connexion</TabsTrigger>
              <TabsTrigger value="signup">Inscription</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={forgotOpen ? handleForgotPassword : handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="votre.adresse@gmail.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
                
                {!forgotOpen && <div className="space-y-2">
                  <Label htmlFor="login-password">Mot de passe</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>}
                
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Patientez...
                    </>
                  ) : forgotOpen ? 'Recevoir un lien' : 'Se connecter'}
                </Button>
                <button
                  type="button"
                  onClick={() => setForgotOpen(!forgotOpen)}
                  className="w-full text-sm text-academic-blue hover:underline"
                >
                  {forgotOpen ? 'Retour à la connexion' : 'Mot de passe oublié ?'}
                </button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Nom complet</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    placeholder="Awa Koné"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="votre.adresse@gmail.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Mot de passe</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                  <p className="text-xs text-muted-foreground">
                    Au moins 6 caractères
                  </p>
                </div>
                
                <label className="flex items-start gap-3 text-sm text-academic-slate">
                  <input
                    type="checkbox"
                    checked={acceptsRules}
                    onChange={(e) => setAcceptsRules(e.target.checked)}
                    required
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#1e3a8a]"
                  />
                  <span>
                    J'ai lu les{' '}
                    <Link to="/regles" target="_blank" className="font-medium text-academic-blue underline">
                      règles et la page de confidentialité
                    </Link>
                    . J'accepte que mes informations soient utilisées comme indiqué, y compris hors de Côte d'Ivoire.
                  </span>
                </label>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Inscription...
                    </>
                  ) : (
                    "S'inscrire"
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      </div>
      </main>
    </div>
  );
};

export default Auth;
