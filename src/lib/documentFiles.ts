import { signaler } from '@/lib/bonhommes';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const PUBLIC_DOCUMENTS_MARKER = '/storage/v1/object/public/documents/';

const isSafeStoragePath = (path: string) =>
  path.length > 0 && !path.startsWith('/') && !path.includes('..') && !path.includes('?');

export const getDocumentStoragePath = (fileUrl: string) => {
  const value = fileUrl.trim();
  if (!value) return null;

  if (!value.includes('://')) {
    return isSafeStoragePath(value) ? value : null;
  }

  try {
    const url = new URL(value);
    const markerIndex = url.pathname.indexOf(PUBLIC_DOCUMENTS_MARKER);
    if (markerIndex === -1) return null;
    const path = decodeURIComponent(url.pathname.slice(markerIndex + PUBLIC_DOCUMENTS_MARKER.length));
    return isSafeStoragePath(path) ? path : null;
  } catch {
    return null;
  }
};

/**
 * Rend le PDF tel que le membre le reçoit : son nom et la date au bas de chaque page.
 * L'auteur récupère son fichier sans mention, et un PDF verrouillé est rendu tel quel.
 */
export const fetchDocumentCopy = async (fileUrl: string) => {
  const path = getDocumentStoragePath(fileUrl);
  if (!path) throw new Error('invalid_document_file_path');

  const [{ data: file, error }, { data: auth }] = await Promise.all([
    supabase.storage.from('documents').download(path),
    supabase.auth.getSession(),
  ]);
  if (error) throw error;
  const bytes = await file.arrayBuffer();
  const original = new Blob([bytes], { type: 'application/pdf' });
  const user = auth.session?.user;
  if (!user) throw new Error('not_signed_in');
  if (path.startsWith(`${user.id}/`)) return { blob: original, stamped: false };

  const [{ stampPdf }, { data: profile }] = await Promise.all([
    import('@/lib/pdfStamp'),
    supabase.from('public_profiles').select('full_name').eq('id', user.id).maybeSingle(),
  ]);
  try {
    const stamped = await stampPdf(bytes, { id: user.id, name: profile?.full_name ?? '' });
    return { blob: new Blob([stamped as BlobPart], { type: 'application/pdf' }), stamped: true };
  } catch (stampError) {
    console.error('Unable to stamp this PDF:', stampError);
    return { blob: original, stamped: false };
  }
};

/** Télécharge un document et compte le téléchargement (une fois par membre, côté base). */
export const downloadDocument = async (doc: { id: string; title: string; file_url: string | null }) => {
  if (!doc.file_url) throw new Error('document_without_file');
  const { blob, stamped } = await fetchDocumentCopy(doc.file_url);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = doc.title.toLowerCase().endsWith('.pdf') ? doc.title : `${doc.title}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  if (!stamped) signaler('telechargement');
  else toast({ title: 'Copie téléchargée', reaction: 'telechargement', description: 'Votre nom et la date figurent au bas des pages.' });

  const { error } = await supabase.rpc('increment_document_downloads', { _document_id: doc.id });
  if (error) console.error('Error incrementing document downloads:', error);
};

/** Retire un travail de son auteur : la fiche d'abord, puis son PDF. */
export const deleteOwnDocument = async (doc: { id: string; file_url: string | null }) => {
  const { data, error } = await supabase.from('documents').delete().eq('id', doc.id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('document_not_deleted');

  const path = doc.file_url ? getDocumentStoragePath(doc.file_url) : null;
  if (path) {
    const { error: storageError } = await supabase.storage.from('documents').remove([path]);
    if (storageError) console.error('Error removing document file:', storageError);
  }
};
