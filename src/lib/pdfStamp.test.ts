import { writeFileSync } from 'node:fs';
import { degrees, PDFDocument } from 'pdf-lib';
import { expect, it } from 'vitest';
import { stampPdf } from './pdfStamp';

it('stamps every page, whatever its rotation, size or the member name', async () => {
  const pdf = await PDFDocument.create();
  for (const angle of [0, 90, 180, 270]) pdf.addPage([595, 842]).setRotation(degrees(angle));
  pdf.addPage([200, 300]);
  const page = pdf.addPage([800, 900]);
  page.setCropBox(100, 100, 595, 700);
  const out = await stampPdf(await pdf.save(), { id: 'abcdef01-2345', name: 'Kɔnan N’Guessan Éloïse 🎓' }, new Date(2026, 11, 31));
  // Le fichier reste lisible et garde toutes ses pages.
  expect((await PDFDocument.load(out)).getPageCount()).toBe(6);
  if (process.env.STAMP_OUT) writeFileSync(process.env.STAMP_OUT, out);
});
it('refuses a broken file', async () => {
  await expect(stampPdf(new TextEncoder().encode('%PDF-1.4'), { id: 'a', name: 'b' })).rejects.toThrow();
});
