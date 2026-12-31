import { useState } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

const KEY = 'derniere-sauvegarde';
const readLast = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};

/** Télécharge les travaux et les informations du site sur l'ordinateur de l'administrateur. */
export const BackupPanel = () => {
  const [progress, setProgress] = useState<string | null>(null);
  const [last, setLast] = useState(readLast);

  const save = async () => {
    setProgress('Lecture des informations…');
    try {
      const { createBackup } = await import('@/lib/backup');
      const { blob, total, missing } = await createBackup((done, count) => setProgress(`PDF ${done} sur ${count}`));
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `studiumarchive-${format(new Date(), 'yyyy-MM-dd')}.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
      if (missing.length) {
        toast({
          title: `Sauvegarde incomplète : ${missing.length} PDF manquant(s)`,
          description: `${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '…' : ''}. Relancez la sauvegarde.`,
          variant: 'destructive',
        });
        return;
      }
      const now = new Date().toISOString();
      try { localStorage.setItem(KEY, now); } catch { /* La date ne sera pas rappelée. */ }
      setLast(now);
      toast({ title: 'Sauvegarde prête', description: `${total} travaux, à garder dans un endroit sûr.` });
    } catch (error) {
      console.error('Backup failed:', error);
      toast({ title: 'Sauvegarde impossible', description: 'Vérifiez votre connexion, puis réessayez.', variant: 'destructive' });
    } finally {
      setProgress(null);
    }
  };

  return (
    <section className="forme-cadre max-w-2xl bg-white p-6 text-academic-slate sm:p-8">
      <h2 className="text-2xl text-academic-navy">Sauvegarder le site</h2>
      <p className="mt-2">
        Un fichier ZIP avec tous les PDF, la liste des travaux, les membres et les échanges, sans les mots de passe.
        Faites-le une fois par semaine, de préférence sur un ordinateur en Wi-Fi.
      </p>
      <p className="mt-2">
        Il contient des noms et des adresses e-mail : gardez-le pour vous, et supprimez les sauvegardes de plus de 30 jours.
      </p>
      <Button onClick={save} disabled={!!progress} className="mt-5">
        <Download className="mr-2 h-4 w-4" />
        {progress ?? 'Télécharger une sauvegarde'}
      </Button>
      <p className="mt-3 text-sm">
        {last
          ? `Dernière sauvegarde sur cet appareil : ${format(new Date(last), 'd MMMM yyyy', { locale: fr })}.`
          : 'Aucune sauvegarde faite sur cet appareil.'}
      </p>
    </section>
  );
};
