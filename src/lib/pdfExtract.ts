import type { Extracted } from "./types";
import type { Result } from "./intake";
export async function pdfExtract(
  source: File,
  preview: (url: string, label: string) => void,
  request: (body: object) => Promise<Result>,
) {
  // PDF text stays in reading order. Render scanned pages only when needed for OCR.
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = "/api/pdf-worker";
  const doc = await pdf.getDocument({ data: await source.arrayBuffer() })
    .promise;
  try {
    const pages: string[] = [];
    const questions: Extracted[] = [],
      modes = new Set<string>();
    async function flush() {
      if (!pages.length) return;
      const result = await request({ pdfText: pages.join("\n") });
      questions.push(...result.questions);
      modes.add(result.mode);
      pages.length = 0;
    }
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const pdfText = content.items
        .map((item) =>
          "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
        )
        .join("")
        .trim();
      const canvas = document.createElement("canvas");
      const viewport = page.getViewport({
        scale: Math.min(
          2,
          2000 / page.getViewport({ scale: 1 }).height,
          1800 / page.getViewport({ scale: 1 }).width,
        ),
      });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      const url = canvas.toDataURL("image/jpeg", 0.9);
      preview(url, "Page " + n + " of " + doc.numPages);
      if (pdfText.length > 14) {
        if (pages.join("\n").length + pdfText.length > 49999) await flush();
        pages.push(pdfText);
        page.cleanup();
        continue;
      }
      const result = await request({ imageBase64: url.split(",")[1] });
      if (result.ocrText) {
        pages.push(result.ocrText);
        page.cleanup();
        continue;
      }
      await flush();
      questions.push(...result.questions);
      modes.add(result.mode);
      page.cleanup();
    }
    await flush();
    return { questions, mode: [...modes].join(" / ") };
  } finally {
    await doc.destroy();
  }
}
