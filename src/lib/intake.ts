import type { Extracted } from "./types";
import { pdfExtract } from "./pdfExtract";
export interface Result {
  ocrText?: string;
  mode: string;
  questions: Extracted[];
}
async function send(body: object): Promise<Result> {
  const response = await fetch("/api/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
export async function processInput(
  source: File | string,
  preview: (url: string, label: string) => void,
  sample = false,
  activeSubjects: string[] = [],
): Promise<Result> {
  const request = (body: object) => send({ ...body, activeSubjects });
  if (typeof source === "string") return request({ text: source, sample });
  if (source.size > 8388608) throw Error("Please choose a file under 8 MB.");
  if (!/\.pdf$/i.test(source.name)) {
    if (/\.(png|jpe?g)$/i.test(source.name)) {
      const image = await createImageBitmap(source);
      const scale = Math.min(1, 2200 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      return request({
        imageBase64: canvas.toDataURL("image/jpeg", 0.91).split(",")[1],
        mimeType: "image/jpeg",
      });
    }
    throw Error("Choose a PDF, JPEG or PNG file.");
  }
  return pdfExtract(source, preview, request);
}
