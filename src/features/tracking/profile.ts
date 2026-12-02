export const PHOTO_LIMIT = 2 * 1024 * 1024;
export function validatePhoto(file: Pick<File, "size" | "type">) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a JPG, PNG, or WebP photo.");
  if (file.size > PHOTO_LIMIT) throw new Error("Choose a photo smaller than 2 MB.");
}
export function canShare(name: string, consent: boolean) {
  return name.trim().length > 0 && name.trim().length <= 80 && consent;
}
export async function preparePhoto(file: File): Promise<Blob> {
  validatePhoto(file);
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const side = Math.min(512, bitmap.width, bitmap.height);
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Photo processing is unavailable.");
  }
  const crop = Math.min(bitmap.width, bitmap.height);
  context.drawImage(
    bitmap,
    (bitmap.width - crop) / 2,
    (bitmap.height - crop) / 2,
    crop,
    crop,
    0,
    0,
    side,
    side,
  );
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not process the photo."))),
      "image/jpeg",
      0.85,
    ),
  );
}
