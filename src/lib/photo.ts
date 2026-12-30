const SIZE = 192;
const MAX_LENGTH = 60000;

/** N'affiche qu'une image enregistrée dans le profil, jamais une adresse extérieure. */
export const safePhoto = (value?: string | null) =>
  value && /^data:image\/jpeg;base64,/.test(value) ? value : undefined;

/** Recadre l'image au centre et la réduit, pour qu'elle pèse quelques kilo-octets. */
export const fileToPhoto = async (file: File): Promise<string> => {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext('2d');
    if (!context || !side) throw new Error('unreadable');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, SIZE, SIZE);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    for (const quality of [0.85, 0.7, 0.5]) {
      const photo = canvas.toDataURL('image/jpeg', quality);
      if (photo.length <= MAX_LENGTH) return photo;
    }
    throw new Error('unreadable');
  } finally {
    URL.revokeObjectURL(url);
  }
};
