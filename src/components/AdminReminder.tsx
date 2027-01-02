import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { buttonVariants } from '@/components/ui/button';
import { useMembershipStatus } from '@/hooks/useMembershipStatus';
import { useMemberCounts } from '@/hooks/useMemberCounts';
import { supabase } from '@/integrations/supabase/client';

/** Sur l'accueil, ce qui attend les responsables. Invisible pour les autres, et quand tout est à jour. */
export const AdminReminder = () => {
  const { isStaff } = useMembershipStatus();
  const members = useMemberCounts().data?.pending.length ?? 0;
  const { data: works = 0 } = useQuery({
    queryKey: ['admin', 'pending-works'],
    enabled: isStaff,
    queryFn: async () => {
      const { count, error } = await supabase
        .from('documents')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending');
      if (error) throw error;
      return count ?? 0;
    },
  });
  if (!isStaff || (!members && !works)) return null;

  return (
    <section aria-label="À faire" className="forme-cadre flex flex-wrap items-center gap-3 border-2 border-[#1e2a5e] bg-white p-5 dark:border-[#ffc93c]">
      <h2 className="mr-auto text-xl text-academic-navy">On vous attend</h2>
      {members > 0 && (
        <Link to="/admin?onglet=members" className={buttonVariants()}>
          {members} {members > 1 ? 'inscriptions' : 'inscription'} à valider
        </Link>
      )}
      {works > 0 && (
        <Link to="/admin?onglet=review" className={buttonVariants({ variant: members ? 'outline' : 'default' })}>
          {works} {works > 1 ? 'travaux' : 'travail'} à valider
        </Link>
      )}
    </section>
  );
};
