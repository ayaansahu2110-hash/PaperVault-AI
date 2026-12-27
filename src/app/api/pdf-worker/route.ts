import { readFile } from "node:fs/promises";
import path from "node:path";
// Serve the exact PDF.js worker version installed with the app.
export async function GET() {
  const worker = await readFile(
    path.join(
      process.cwd(),
      "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
    ),
    "utf8",
  );
  return new Response(worker, {
    headers: {
      "Content-Type": "text/javascript",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
