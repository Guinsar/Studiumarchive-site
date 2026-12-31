import { useEffect } from 'react';
import { Header } from '@/components/Header';
import { PageBand } from '@/components/PageBand';

const CONTACT = 'konanhansguinsar@gmail.com';

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="forme-cadre bg-white p-6 sm:p-8">
    <h2 className="font-display text-2xl text-academic-navy">{title}</h2>
    <div className="mt-3 space-y-3 leading-relaxed text-academic-slate [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
      {children}
    </div>
  </section>
);

const Mail = () => (
  <a href={`mailto:${CONTACT}`} className="break-all font-medium text-academic-blue underline">{CONTACT}</a>
);

const Rules = () => {
  useEffect(() => {
    document.title = 'Règles et confidentialité | StudiumArchive';
  }, []);

  return (
    <div className="min-h-screen bg-page">
      <Header />
      <PageBand title="Règles et confidentialité" width="max-w-3xl">
        <p>Ce que vous pouvez déposer, et ce que le site fait de vos informations. Version du 31 décembre 2026.</p>
      </PageBand>
      <main className="container mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Section title="Qui s'occupe du site">
          <p>
            StudiumArchive est un projet étudiant, gratuit et en version d'essai. Il n'engage pas l'université. Son
            responsable est Hans Guinsar KONAN, étudiant en droit public à l'Université Félix Houphouët-Boigny.
          </p>
          <p>Pour toute question ou demande : <Mail /></p>
        </Section>

        <Section title="Ce que vous pouvez déposer">
          <ul>
            <li>Des travaux dont vous êtes l'auteur. Pour un travail de groupe, il faut l'accord de tous les coauteurs.</li>
            <li>Des travaux qui citent leurs sources. Les textes recopiés sans mention de leur auteur sont refusés.</li>
            <li>Pas de devoir en cours : attendez que toutes les copies soient rendues avant de déposer la vôtre.</li>
            <li>Pas de cours, de livre ou d'article écrit par quelqu'un d'autre, sauf avec son autorisation.</li>
            <li>
              Pas d'informations privées sur d'autres personnes : retirez les numéros de téléphone, adresses, cartes
              d'étudiant et données confidentielles recueillies en stage.
            </li>
          </ul>
          <p>Un responsable regarde chaque travail avant sa publication. Il peut le refuser ou le retirer.</p>
        </Section>

        <Section title="Vos droits sur votre travail">
          <p>
            Vous en restez l'auteur. En le déposant, vous autorisez seulement StudiumArchive à le conserver et à le
            montrer gratuitement aux membres validés, qui peuvent le lire et le télécharger. Il ne sera pas vendu.
          </p>
          <p>
            Vous pouvez le retirer à tout moment depuis votre tableau de bord. Les copies déjà téléchargées par des
            membres ne peuvent pas être rappelées. Elles portent le nom du membre qui les a obtenues, sauf si votre PDF est verrouillé, et les
            règles du site interdisent de les diffuser sans votre accord. Une copie
            de sauvegarde peut aussi subsister chez le responsable du site, pendant 30 jours au plus.
          </p>
        </Section>

        <Section title="Quand vous utilisez le travail d'un autre">
          <p>
            Servez-vous-en pour comprendre, pas pour recopier. Vérifiez les sources, mentionnez l'auteur si vous reprenez
            une idée ou un passage, et ne diffusez pas son fichier ailleurs sans son accord.
          </p>
          <p>Dans les conversations et les commentaires, discutez les idées sans attaquer les personnes.</p>
        </Section>

        <Section title="Signaler un problème">
          <p>
            Un travail vous appartient, est plagié ou contient des informations privées ? Utilisez le drapeau sur sa fiche,
            ou écrivez à <Mail /> en indiquant son titre et la raison. Il n'est pas nécessaire d'avoir un compte.
          </p>
        </Section>

        <Section title="Les informations que nous gardons">
          <ul>
            <li>Votre nom et votre adresse e-mail, pour créer et valider votre compte.</li>
            <li>Votre mot de passe, sous une forme chiffrée : personne ne peut le lire.</li>
            <li>Ce que vous ajoutez vous-même : établissement, présentation, photo, travaux, notes, commentaires, messages, demandes, favoris, votes et arguments au procès de la semaine. Le vote reste secret, l'argument est signé.</li>
            <li>Les données techniques nécessaires au fonctionnement, comme l'adresse IP enregistrée par nos hébergeurs.</li>
          </ul>
          <p>
            Elles servent à faire fonctionner le site et à éviter les abus. Il n'y a ni publicité, ni revente, ni outil
            de suivi publicitaire. Votre navigateur garde seulement votre connexion et vos préférences d'affichage.
          </p>
        </Section>

        <Section title="Qui peut les voir">
          <p>
            Les membres validés voient votre nom, votre photo, votre profil, vos travaux publiés et vos messages. Votre adresse e-mail
            n'est visible que par les administrateurs. Les intervenants peuvent lire les travaux en attente.
          </p>
          <p>
            Quand vous ouvrez ou téléchargez le travail d'un autre, votre nom, une référence de votre compte et la date
            sont inscrits au bas des pages. Toute personne qui reçoit cette copie peut donc les lire.
          </p>
          <p>
            Le site repose sur deux prestataires : Supabase, pour les comptes et les fichiers, et Vercel, pour
            l'affichage. Vos informations sont donc traitées hors de Côte d'Ivoire.
          </p>
        </Section>

        <Section title="Combien de temps, et vos droits">
          <p>
            Vos informations sont gardées tant que votre compte existe. Si vous demandez sa suppression, votre compte, vos
            travaux et vos messages sont supprimés du site, puis des sauvegardes sous 30 jours.
          </p>
          <p>
            Vous pouvez demander à consulter vos informations, à les corriger ou à les supprimer, et vous opposer à leur
            utilisation. Vous pouvez aussi refuser de les donner : dans ce cas, il n'est pas possible de créer un compte.
            Écrivez à <Mail />. Une réponse vous sera donnée dans un délai d'un mois au plus.
          </p>
          <p>
            Ces droits sont prévus par la loi n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère
            personnel. L'autorité compétente en Côte d'Ivoire est l'ARTCI.
          </p>
        </Section>
      </main>
    </div>
  );
};

export default Rules;
