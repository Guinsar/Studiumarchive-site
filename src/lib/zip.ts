/** Archive ZIP sans compression : les PDF sont déjà compressés, inutile d'ajouter une dépendance. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export const crc32 = (bytes: Uint8Array) => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const record = (size: number, write: (view: DataView) => void) => {
  const bytes = new Uint8Array(size);
  write(new DataView(bytes.buffer));
  return bytes;
};

export const createZip = (date = new Date()) => {
  const parts: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let directorySize = 0;
  let count = 0;
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();

  return {
    add(name: string, content: Uint8Array | string) {
      const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
      const path = new TextEncoder().encode(name);
      const crc = crc32(bytes);
      // Champs communs à l'en-tête du fichier et à la table finale. 0x0800 : nom en UTF-8.
      const common = (view: DataView, at: number) => {
        view.setUint16(at, 20, true);
        view.setUint16(at + 2, 0x0800, true);
        view.setUint16(at + 6, time, true);
        view.setUint16(at + 8, day, true);
        view.setUint32(at + 10, crc, true);
        view.setUint32(at + 14, bytes.length, true);
        view.setUint32(at + 18, bytes.length, true);
        view.setUint16(at + 22, path.length, true);
      };
      const start = offset;
      parts.push(record(30, (view) => { view.setUint32(0, 0x04034b50, true); common(view, 4); }), path, new Blob([bytes as BlobPart]));
      offset += 30 + path.length + bytes.length;
      directory.push(record(46, (view) => {
        view.setUint32(0, 0x02014b50, true);
        view.setUint16(4, 20, true);
        common(view, 6);
        view.setUint32(42, start, true);
      }), path);
      directorySize += 46 + path.length;
      count += 1;
    },
    toBlob() {
      const end = record(22, (view) => {
        view.setUint32(0, 0x06054b50, true);
        view.setUint16(8, count, true);
        view.setUint16(10, count, true);
        view.setUint32(12, directorySize, true);
        view.setUint32(16, offset, true);
      });
      return new Blob([...parts, ...directory, end], { type: 'application/zip' });
    },
  };
};
