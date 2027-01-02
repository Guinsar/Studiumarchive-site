import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  BookOpen, Download, FileCheck, FileText, Flag, HardDriveDownload, MessageSquare, Scale, Search, Upload, UserPlus, Users,
} from 'lucide-react';
import { Chiffre, Raccourci, SectionTableau } from '@/components/tableau/Tuiles';
import { useMemberCounts } from '@/hooks/useMemberCounts';
import { useTrial } from '@/hooks/useTrial';
import { supabase } from '@/integrations/supabase/client';
import { latest, type ActivityItem } from '@/lib/salutation';

const WEEK = 7 * 86_400_000;
const ICONS = { membre: UserPlus, travail: FileText, commentaire: MessageSquare, conversation: MessageSquare };
const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

const useOverview = (isAdmin: boolean) =>
  useQuery({
    queryKey: ['admin', 'overview', isAdmin],
    refetchInterval: 60_000,
    queryFn: async () => {
      const since = new Date(Date.now() - WEEK).toISOString();
      const [documents, reports, requests, messages, comments, conversations, newMembers] = await Promise.all([
        supabase.from('documents').select('id, title, status, created_at, downloads_count').order('created_at', { ascending: false }),
        supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('document_requests').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('conversation_messages').select('id', { count: 'exact', head: true }).gte('created_at', since),
        supabase.from('comments').select('id, document_id, content, created_at', { count: 'exact' })
          .gte('created_at', since).order('created_at', { ascending: false }).limit(8),
        supabase.from('conversations').select('id, title, created_at').order('created_at', { ascending: false }).limit(8),
        // Seuls les administrateurs lisent la liste des comptes.
        isAdmin
          ? supabase.from('profiles').select('id, full_name, created_at', { count: 'exact' })
            .gte('created_at', since).order('created_at', { ascending: false }).limit(8)
          : null,
      ]);
      // Les demandes sont facultatives : la page reste utile sans elles.
      const error = documents.error || reports.error || messages.error || comments.error || conversations.error || newMembers?.error;
      if (error) throw error;

      const works = documents.data!;
      const activity: ActivityItem[] = [
        ...works.slice(0, 8).map((doc) => ({
          id: `d${doc.id}`, kind: 'travail' as const, at: doc.created_at, link: `/document/${doc.id}`, text: `Travail déposé : ${doc.title}`,
        })),
        ...comments.data!.map((comment) => ({
          id: `c${comment.id}`, kind: 'commentaire' as const, at: comment.created_at, link: `/document/${comment.document_id}`,
          text: `Commentaire : ${comment.content}`,
        })),
        ...conversations.data!.map((conversation) => ({
          id: `v${conversation.id}`, kind: 'conversation' as const, at: conversation.created_at,
          link: `/?tab=conversations&conversation=${conversation.id}`, text: `Conversation ouverte : ${conversation.title}`,
        })),
        ...(newMembers?.data ?? []).map((member) => ({
          id: `m${member.id}`, kind: 'membre' as const, at: member.created_at, link: '/admin?onglet=members',
          text: `Inscription : ${member.full_name || 'nouveau membre'}`,
        })),
      ];

      return {
        published: works.filter((doc) => doc.status === 'published').length,
        pending: works.filter((doc) => doc.status === 'pending').length,
        newWorks: works.filter((doc) => Date.parse(doc.created_at) >= Date.now() - WEEK).length,
        downloads: works.reduce((sum, doc) => sum + (doc.downloads_count ?? 0), 0),
        reports: reports.count ?? 0,
        requests: requests.error ? null : requests.count ?? 0,
        exchanges: (messages.count ?? 0) + (comments.count ?? 0),
        newMembers: newMembers?.count ?? 0,
        activity: latest(activity),
      };
    },
  });

/** Accueil de l'administration : ce qui attend, où aller, et les chiffres du site, relus chaque minute. */
export const AdminOverview = ({ isAdmin }: { isAdmin: boolean }) => {
  const { data, error, dataUpdatedAt, refetch } = useOverview(isAdmin);
  const { data: members } = useMemberCounts();
  const { data: trialPage } = useTrial();

  if (error && !data) {
    return (
      <p role="alert" className="text-academic-slate">
        Les chiffres n'ont pas pu être lus.{' '}
        <button type="button" onClick={() => refetch()} className="font-medium text-academic-blue underline">Réessayer</button>
      </p>
    );
  }
  if (!data) return <p className="text-academic-slate">Lecture des chiffres…</p>;

  const waiting = members?.pending.length ?? 0;
  const trial = trialPage?.trial;
  const tasks = [
    waiting > 0 && { to: '/admin?onglet=members', text: plural(waiting, 'inscription à valider', 'inscriptions à valider') },
    data.pending > 0 && { to: '/admin?onglet=review', text: plural(data.pending, 'travail à valider', 'travaux à valider') },
    data.reports > 0 && { to: '/admin?onglet=reports', text: plural(data.reports, 'signalement à traiter', 'signalements à traiter') },
  ].filter((task) => !!task);

  return (
    <div className="space-y-10">
      <section className="forme-cadre bg-[#ffc93c] p-6 text-[#1e2a5e] sm:p-8">
        <h2 className="text-2xl !text-[#1e2a5e]">{tasks.length ? 'On vous attend' : 'Tout est à jour'}</h2>
        {tasks.length ? (
          <ul className="mt-4 flex flex-wrap gap-3">
            {tasks.map((task) => (
              <li key={task.to}>
                <Link
                  to={task.to}
                  className="forme-feuille inline-block bg-[#1e2a5e] px-4 py-2 font-medium text-white hover:bg-[#1e3a8a] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1e2a5e]"
                >
                  {task.text}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2">Aucune inscription, aucun travail et aucun signalement n'attend votre décision.</p>
        )}
      </section>

      <SectionTableau title="Où voulez-vous aller ?">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Raccourci to="/admin?onglet=review" icon={FileCheck} title="À valider" text="Lire et publier les travaux déposés" couleur="#1e3a8a" badge={data.pending} />
          {isAdmin && <Raccourci to="/admin?onglet=members" icon={Users} title="Membres" text="Accepter et retrouver les inscrits" couleur="#065f46" badge={waiting} />}
          <Raccourci to="/admin?onglet=documents" icon={BookOpen} title="Documents" text="Classer et certifier les travaux" couleur="#9a3412" />
          <Raccourci to="/admin?onglet=reports" icon={Flag} title="Signalements" text="Voir ce que les membres signalent" couleur="#9f1239" badge={data.reports} />
          {isAdmin && <Raccourci to="/admin?onglet=team" icon={UserPlus} title="Intervenants" text="Nommer les docteurs qui vous aident" couleur="#4c1d95" />}
          <Raccourci to="/?tab=trial" icon={Scale} title="Le procès" text={trial && !trial.ended ? 'Suivre le débat en cours' : 'Lancer une nouvelle question'} couleur="#115e59" />
          <Raccourci to="/?tab=submit" icon={Upload} title="Déposer" text="Ajouter un travail à la bibliothèque" couleur="#1e3a8a" />
          {isAdmin && <Raccourci to="/admin?onglet=backup" icon={HardDriveDownload} title="Sauvegarde" text="Garder une copie du site" couleur="#9a3412" />}
        </div>
      </SectionTableau>

      <SectionTableau
        title="Le site en chiffres"
        aside={(
          <p className="text-sm text-academic-slate">
            Mis à jour à {new Date(dataUpdatedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      >
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {isAdmin && (
            <Chiffre label="Membres inscrits" value={members?.total ?? 0} icon={Users} couleur="#065f46" hint={`+${data.newMembers} sur 7 jours`} />
          )}
          <Chiffre label="Travaux publiés" value={data.published} icon={BookOpen} couleur="#1e3a8a" hint={`${plural(data.newWorks, 'dépôt', 'dépôts')} sur 7 jours`} />
          <Chiffre label="Téléchargements" value={data.downloads} icon={Download} couleur="#9a3412" hint="depuis l'ouverture" />
          <Chiffre label="Messages et commentaires" value={data.exchanges} icon={MessageSquare} couleur="#4c1d95" hint="sur 7 jours" />
          {data.requests !== null && <Chiffre label="Demandes ouvertes" value={data.requests} icon={Search} couleur="#9f1239" hint="dans « Je cherche… »" />}
          {trialPage && (
            <Chiffre
              label="Votes au procès"
              value={trial && !trial.ended ? trial.voters : 0}
              icon={Scale}
              couleur="#115e59"
              hint={trial && !trial.ended
                ? `verdict ${formatDistanceToNow(new Date(trial.ends_at), { addSuffix: true, locale: fr })}`
                : 'aucun procès en cours'}
            />
          )}
        </div>
      </SectionTableau>

      <SectionTableau title="Ce qui vient de se passer">
        {data.activity.length === 0 ? (
          <p className="text-academic-slate">Rien pour l'instant. Le premier dépôt s'affichera ici.</p>
        ) : (
          <ol className="forme-cadre divide-y divide-slate-200 bg-white px-5 dark:divide-slate-700">
            {data.activity.map((item) => {
              const Icon = ICONS[item.kind];
              return (
                <li key={item.id} className="flex items-start gap-3 py-4">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-academic-blue" aria-hidden="true" />
                  <div className="min-w-0">
                    <Link to={item.link} className="line-clamp-2 break-words text-academic-navy hover:underline">{item.text}</Link>
                    <p className="text-sm text-academic-slate">
                      {formatDistanceToNow(new Date(item.at), { addSuffix: true, locale: fr })}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </SectionTableau>
    </div>
  );
};
