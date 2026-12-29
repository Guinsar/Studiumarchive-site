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

export const createDocumentSignedUrl = async (fileUrl: string, downloadName?: string) => {
  const path = getDocumentStoragePath(fileUrl);
  if (!path) throw new Error('invalid_document_file_path');

  const { data, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(path, 60, downloadName ? { download: downloadName } : undefined);

  if (error) throw error;
  if (!data?.signedUrl) throw new Error('document_signed_url_unavailable');
  return data.signedUrl;
};

const downloadDocumentFile = async (fileUrl: string, title: string) => {
  const filename = title.toLowerCase().endsWith('.pdf') ? title : `${title}.pdf`;
  const signedUrl = await createDocumentSignedUrl(fileUrl, filename);
  const link = document.createElement('a');
  link.href = signedUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
};


/** Télécharge un document et compte le téléchargement (une fois par membre, côté base). */
export const downloadDocument = async (doc: { id: string; title: string; file_url: string | null }) => {
  if (!doc.file_url) throw new Error('document_without_file');
  await downloadDocumentFile(doc.file_url, doc.title);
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
