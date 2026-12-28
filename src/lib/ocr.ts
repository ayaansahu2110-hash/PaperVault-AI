import path from "node:path";
import { createWorker } from "tesseract.js";

// Bundled English data keeps the scan on this server. Each job owns its worker.
export async function readImage(data: Buffer) {
  const worker = await createWorker("eng", 1, {
    langPath: path.join(
      process.cwd(),
      "node_modules",
      "@tesseract.js-data",
      "eng",
      "4.0.0_best_int",
    ),
    cacheMethod: "none",
  });
  try {
    return (await worker.recognize(data)).data.text;
  } finally {
    await worker.terminate();
  }
}
