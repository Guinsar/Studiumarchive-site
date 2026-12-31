export interface CitableDocument {
  id: string;
  title: string;
  year?: number | null;
  institution?: string | null;
  domain?: string | null;
  level?: string | null;
  work_type?: string | null;
  description?: string | null;
  authorName?: string;
}

export const apaCitation = (doc: CitableDocument) =>
  `${doc.authorName || 'Auteur inconnu'} (${doc.year || 's.d.'}). ${doc.title} [${[doc.work_type || 'Travail', doc.institution].filter(Boolean).join(', ')}]. StudiumArchive.`;

const bibtexKind = (type?: string | null) =>
  type === 'Thèse' ? 'phdthesis' : type === 'Mémoire' ? 'mastersthesis' : 'misc';

export const bibtexEntry = (doc: CitableDocument) =>
  `@${bibtexKind(doc.work_type)}{${doc.id.slice(0, 8)},\n  author = {${doc.authorName || 'Auteur inconnu'}},\n  title = {${doc.title}},\n  year = {${doc.year || ''}},\n  school = {${doc.institution || ''}},\n  note = {StudiumArchive}\n}`;

export const toBibtex = (docs: CitableDocument[]) => docs.map(bibtexEntry).join('\n\n');

export const escapeCsv = (value: string) => {
  // Quoting alone does not stop spreadsheet applications executing formulas.
  const safe = /^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const toCsv = (docs: CitableDocument[]) => {
  const header = ['Titre', 'Auteur', 'Année', 'Établissement', 'Domaine', 'Niveau'];
  const rows = docs.map((d) =>
    [d.title, d.authorName || '', d.year ? String(d.year) : '', d.institution || '', d.domain || '', d.level || '']
      .map(escapeCsv)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
};

export const downloadText = (content: string, filename: string, mime: string) => {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const printBibliography = (docs: CitableDocument[]) => {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Bibliographie — StudiumArchive</title>
<style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;line-height:1.6;color:#1e293b}h1{font-size:22px}li{margin-bottom:12px}</style>
</head><body><h1>Bibliographie</h1><ol>${docs
    .map((d) => `<li>${apaCitation(d).replace(/[<>]/g, '')}</li>`)
    .join('')}</ol></body></html>`;
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
  return true;
};
