/**
 * Compresse une image côté navigateur avant l'envoi : réduit la taille à
 * `maxCote` px maximum (largeur ou hauteur) et ré-encode en WebP qualité 0.9,
 * ce qui est visuellement identique à l'œil mais 3 à 10 fois plus léger.
 * Garde l'original si la version compressée n'est pas plus petite, et ne
 * touche pas aux GIF / SVG (animations, vectoriel).
 */
export async function compresserImage(file: File, maxCote = 2000, qualite = 0.9): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const echelle = Math.min(1, maxCote / Math.max(bitmap.width, bitmap.height));
    const largeur = Math.round(bitmap.width * echelle);
    const hauteur = Math.round(bitmap.height * echelle);

    const canvas = document.createElement("canvas");
    canvas.width = largeur;
    canvas.height = hauteur;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, largeur, hauteur);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", qualite));
    if (!blob || blob.size >= file.size) return file;

    const nom = file.name.replace(/\.[^.]+$/, "") + ".webp";
    return new File([blob], nom, { type: "image/webp" });
  } catch {
    return file;
  }
}
