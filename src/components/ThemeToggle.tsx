import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { signaler } from '@/lib/bonhommes';
import { useTheme } from '@/hooks/useTheme';

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => {
        toggleTheme();
        signaler(theme === 'dark' ? 'clair' : 'sombre');
      }}
      aria-label={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}
      title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
      className="text-academic-slate hover:text-academic-blue"
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
};
