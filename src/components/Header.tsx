import { useState } from 'react';
import { User, Search, LogOut, LayoutDashboard, Shield, Library, FolderOpen } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { Button } from '@/components/ui/button';
import { signaler } from '@/lib/bonhommes';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { Link, useNavigate } from 'react-router-dom';
import { DOMAINS } from '@/lib/domains';
import { toast } from '@/hooks/use-toast';
import { useInstall } from '@/lib/install';
import { NotificationBell } from './NotificationBell';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { isAdmin, isModerator } = useUserRole();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    setIsMenuOpen(false);
    await signOut();
    navigate('/auth');
    // Le temps que les personnages de la page suivante soient en place.
    window.setTimeout(() => signaler('deconnexion'), 900);
  };

  const { mode: installMode, install } = useInstall();
  const handleInstall = () => {
    setIsMenuOpen(false);
    if (installMode === 'prompt') install();
    else {
      toast({
        title: "Installer sur l'iPhone ou l'iPad",
        description: "Dans Safari, touchez Partager, puis « Sur l'écran d'accueil ».",
      });
    }
  };

  const mobileLink = (to: string, label: string) => (
    <Link
      to={to}
      onClick={() => setIsMenuOpen(false)}
      className="py-1 text-academic-slate hover:text-academic-blue transition-colors"
    >
      {label}
    </Link>
  );

  return (
    <header className="bg-white/90 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex min-w-0 items-center space-x-2 sm:space-x-3">
            <img src="/icons/icon.svg" alt="" className="h-10 w-10 rounded-lg" />
            <div>
              <p className="font-display text-base sm:text-xl font-semibold text-academic-navy">StudiumArchive</p>
              <p className="hidden sm:block lg:hidden xl:block whitespace-nowrap text-xs text-academic-slate">La bibliothèque des étudiants en droit</p>
            </div>
          </Link>

          <div className="flex items-center lg:space-x-6">
            <nav className="hidden lg:flex items-center space-x-6 whitespace-nowrap">
              <Link to="/" className="text-academic-slate hover:text-academic-blue transition-colors">
                Accueil
              </Link>
              <Link to="/?tab=library" className="text-academic-slate hover:text-academic-blue transition-colors">
                Bibliothèque
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger className="text-academic-slate hover:text-academic-blue transition-colors">
                  Domaines
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="bg-white z-[100]">
                  {DOMAINS.map((d) => (
                    <DropdownMenuItem
                      key={d.slug}
                      className="cursor-pointer"
                      onClick={() => navigate(`/domaine/${d.slug}`)}
                    >
                      {d.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Link to="/a-propos" className="text-academic-slate hover:text-academic-blue transition-colors">
                À propos
              </Link>
            </nav>
            
            <div className="flex items-center sm:space-x-2">
              <Button
                variant="ghost"
                size="sm"
                className="hidden lg:inline-flex text-academic-slate"
                onClick={() => navigate('/?tab=search')}
              >
                <Search className="h-4 w-4 mr-2" />
                Rechercher
              </Button>
              
              <ThemeToggle />

              {user && <NotificationBell />}
              
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="hidden lg:inline-flex text-academic-slate">
                      <User className="h-4 w-4 mr-2" />
                      Mon compte
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-white z-[100]">
                    <DropdownMenuLabel className="truncate" title={user.email}>{user.email}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/dashboard')} className="cursor-pointer">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Tableau de bord</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      <span>Mon profil</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/collections')} className="cursor-pointer">
                      <FolderOpen className="mr-2 h-4 w-4" />
                      <span>Mes collections</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/bibliographie')} className="cursor-pointer">
                      <Library className="mr-2 h-4 w-4" />
                      <span>Exporter une bibliographie</span>
                    </DropdownMenuItem>
                    {(isAdmin || isModerator) && (
                      <DropdownMenuItem onClick={() => navigate('/admin')} className="cursor-pointer">
                        <Shield className="mr-2 h-4 w-4" />
                        <span>{isAdmin ? 'Administration' : 'Espace intervenant'}</span>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Se déconnecter</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button 
                  onClick={() => navigate('/auth')}
                  size="sm"
                  className="hidden lg:inline-flex"
                >
                  <User className="h-4 w-4 mr-2" />
                  Connexion
                </Button>
              )}

              <button
                type="button"
                aria-label={isMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                aria-expanded={isMenuOpen}
                className="lg:hidden p-2 text-academic-slate"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                <div className="w-5 h-5 flex flex-col justify-center space-y-1">
                  <div className="w-full h-0.5 bg-current"></div>
                  <div className="w-full h-0.5 bg-current"></div>
                  <div className="w-full h-0.5 bg-current"></div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {isMenuOpen && (
          <div className="lg:hidden mt-4 max-h-[75vh] overflow-y-auto p-4 bg-white rounded-lg shadow-lg border animate-slide-in">
            <nav className="flex flex-col space-y-3">
              <Link to="/" onClick={() => setIsMenuOpen(false)} className="text-academic-slate hover:text-academic-blue transition-colors">
                Accueil
              </Link>
              <Link to="/?tab=library" onClick={() => setIsMenuOpen(false)} className="text-academic-slate hover:text-academic-blue transition-colors">
                Bibliothèque
              </Link>
              <Link to="/a-propos" onClick={() => setIsMenuOpen(false)} className="text-academic-slate hover:text-academic-blue transition-colors">
                À propos
              </Link>
              <hr className="my-2" />
              <Link to="/?tab=search" onClick={() => setIsMenuOpen(false)} className="text-academic-slate hover:text-academic-blue transition-colors">
                Rechercher
              </Link>
              <div className="flex flex-wrap gap-2">
                {DOMAINS.map((d) => (
                  <Link
                    key={d.slug}
                    to={`/domaine/${d.slug}`}
                    onClick={() => setIsMenuOpen(false)}
                    className="px-2 py-1 text-sm rounded-full bg-academic-blue/10 text-academic-blue"
                  >
                    {d.name}
                  </Link>
                ))}
              </div>
              {installMode && (
                <button
                  type="button"
                  onClick={handleInstall}
                  className="py-1 text-left font-medium text-academic-blue"
                >
                  Installer l'application
                </button>
              )}
              <hr className="my-2" />
              {user ? (
                <>
                  {(isAdmin || isModerator) && mobileLink('/admin', isAdmin ? 'Administration' : 'Espace intervenant')}
                  {mobileLink('/?tab=submit', 'Déposer un travail')}
                  {mobileLink('/?tab=requests', 'Je cherche un travail')}
                  {mobileLink('/?tab=trial', 'Le procès de la semaine')}
                  {mobileLink('/?tab=conversations', 'Conversations')}
                  {mobileLink('/dashboard', 'Tableau de bord')}
                  {mobileLink('/collections', 'Mes collections')}
                  {mobileLink('/bibliographie', 'Exporter une bibliographie')}
                  {mobileLink('/profile', 'Mon profil')}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="py-1 text-left text-academic-slate hover:text-academic-blue transition-colors"
                  >
                    Se déconnecter
                  </button>
                </>
              ) : (
                mobileLink('/auth', 'Connexion')
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};
