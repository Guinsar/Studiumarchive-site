import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib';
import { memberReference } from '@/lib/memberReference';


/** La police intégrée ne connaît que l'alphabet latin : on retire les accents rares, puis ce qui reste d'inconnu. */
const CLOSE: Record<string, string> = { ɔ: 'o', Ɔ: 'O', ɛ: 'e', Ɛ: 'E', ŋ: 'n', Ŋ: 'N', ɩ: 'i', ʋ: 'u' };

const writable = (text: string, font: PDFFont) => {
  const known = new Set(font.getCharacterSet());
  const has = (char: string) => known.has(char.codePointAt(0)!);
  return [...text.normalize('NFC')]
    .map((char) => (has(char) ? char : CLOSE[char] ?? [...char.normalize('NFD')].filter(has).join('')))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
};

/** Inscrit au bas de chaque page à qui et quand la copie a été remise. */
export const stampPdf = async (bytes: ArrayBuffer | Uint8Array, member: { id: string; name: string }, date = new Date()) => {
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const name = writable(member.name, font).slice(0, 60) || 'un membre';
  const day = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const text = writable(
    `Copie remise à ${name} (réf. ${memberReference(member.id)}) le ${day}, StudiumArchive. Ne pas diffuser sans l'accord de l'auteur.`,
    font,
  );

  for (const page of pdf.getPages()) {
    const box = page.getCropBox();
    const turn = ((page.getRotation().angle % 360) + 360) % 360;
    const sideways = turn === 90 || turn === 270;
    const width = sideways ? box.height : box.width;
    const size = Math.min(7.5, (7.5 * width * 0.92) / font.widthOfTextAtSize(text, 7.5));
    const along = (width - font.widthOfTextAtSize(text, size)) / 2;
    const up = 10;
    // Une page peut être tournée à l'affichage : on place le texte en bas de ce que voit le lecteur.
    const [x, y] = {
      0: [box.x + along, box.y + up],
      90: [box.x + box.width - up, box.y + along],
      180: [box.x + box.width - along, box.y + box.height - up],
      270: [box.x + up, box.y + box.height - along],
    }[turn] ?? [box.x + along, box.y + up];
    page.drawText(text, { x, y, size, font, color: rgb(0.35, 0.35, 0.4), rotate: degrees(turn) });
  }
  return pdf.save({ updateFieldAppearances: false });
};
