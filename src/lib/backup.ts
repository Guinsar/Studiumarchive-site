import { supabase } from '@/integrations/supabase/client';
import { escapeCsv } from '@/lib/citations';
import { getDocumentStoragePath } from '@/lib/documentFiles';
import { createZip } from '@/lib/zip';

const PAGE = 500;
// Ni notes individuelles ni votes du procès : la base ne les montre pas à l'administrateur.
const TABLES = [
  'documents', 'profiles', 'member_approvals', 'user_roles', 'conversations', 'conversation_messages',
  'comments', 'document_requests', 'reports',
] as const;

type Row = Record<string, unknown>;

const readTable = async (table: (typeof TABLES)[number]) => {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from(table).select('*').order(table === 'member_approvals' ? 'user_id' : 'id').range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (data.length < PAGE) return rows;
  }
};

/** Nom de fichier lisible, unique et accepté par Windows. */
export const backupFileName = (title: string, id: string) => {
  const clean = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  return `${clean || 'travail'}_${id.slice(0, 8)}.pdf`;
};

const README = `Sauvegarde de StudiumArchive

travaux/      les PDF
travaux.csv   la liste des travaux, à ouvrir avec Excel
donnees.json  membres, travaux, conversations, commentaires, demandes et signalements

N'y figurent pas : les mots de passe, les photos de profil, les notes données par chacun,
les favoris et le procès de la semaine.

Ce dossier contient des noms et des adresses e-mail. Ne le partagez pas.
Supprimez cette sauvegarde au bout de 30 jours, quand vous en avez une plus récente :
elle peut contenir des travaux que leurs auteurs ont retirés depuis.
`;

/** Rassemble les informations et les PDF. Renvoie l'archive et les titres dont le PDF manque. */
export const createBackup = async (onProgress: (done: number, total: number) => void) => {
  const zip = createZip();
  const data: Record<string, Row[]> = {};
  for (const table of TABLES) data[table] = await readTable(table);

  const documents = data.documents as { id: string; title: string; file_url: string | null; user_id: string; [key: string]: unknown }[];
  const names = new Map(data.profiles.map((profile) => [profile.id, profile.full_name]));
  const missing: string[] = [];
  const lines = [['Titre', 'Auteur', 'Type', 'Matière', 'Sujet', 'Session', 'Domaine', 'Niveau', 'Établissement', 'Année', 'État', 'Déposé le', 'Fichier'].map(escapeCsv).join(';')];

  for (const [index, doc] of documents.entries()) {
    onProgress(index, documents.length);
    const path = doc.file_url ? getDocumentStoragePath(doc.file_url) : null;
    let file = '';
    if (path) {
      const { data: blob } = await supabase.storage.from('documents').download(path);
      if (blob) {
        file = `travaux/${backupFileName(doc.title, doc.id)}`;
        zip.add(file, new Uint8Array(await blob.arrayBuffer()));
      }
    }
    if (!file) missing.push(doc.title);
    lines.push([doc.title, names.get(doc.user_id), doc.work_type, doc.course, doc.assignment, doc.exam_session, doc.domain, doc.level, doc.institution, doc.year, doc.status, doc.created_at, file || 'PDF manquant']
      .map((value) => escapeCsv(value == null ? '' : String(value))).join(';'));
  }
  onProgress(documents.length, documents.length);

  zip.add('travaux.csv', `\ufeff${lines.join('\r\n')}`);
  zip.add('donnees.json', JSON.stringify({ date: new Date().toISOString(), ...data }, null, 1));
  zip.add('LISEZ-MOI.txt', README);
  return { blob: zip.toBlob(), total: documents.length, missing };
};
