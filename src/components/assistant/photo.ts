import { imageLimit, photoTypes } from "@/lib/coach";

export async function preparePhoto(file: File) {
  if (!photoTypes.some((type) => type === file.type))
    throw Error("Choose a PNG, JPEG or WebP image.");
  if (file.size > imageLimit) throw Error("Choose a photo up to 5 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 24000000)
      throw Error("Crop the photo to one question first.");
    if (file.size > 1.5 * 1024 * 1024) {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw Error("Try a smaller photo.");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/jpeg", 0.84);
      if (url.length < (file.size * 4) / 3) return url;
    }
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(Error("Could not read this photo."));
      reader.readAsDataURL(file);
    });
  } finally {
    bitmap.close();
  }
}
