import { sharedAllowance } from "@/lib/rateLimit";
import { subjectName } from "@/lib/subjects";
import { z } from "zod";
import path from "node:path";
import { createWorker } from "tesseract.js";
import { parseLocal, sample } from "@/lib/ai";

const input = z.object({
  activeSubjects: z.array(subjectName).max(500).optional(),
  text: z.string().max(50000).optional(),
  pdfText: z.string().max(50000).optional(),
  imageBase64: z.string().max(11500000).optional(),
  audioBase64: z.string().max(11500000).optional(),
  mimeType: z
    .enum([
      "image/png",
      "image/jpeg",
      "audio/mpeg",
      "audio/mp4",
      "audio/wav",
      "audio/webm",
      "audio/ogg",
    ])
    .optional(),
  sample: z.boolean().optional(),
});
const fail = (error: string, status = 422) =>
  Response.json({ error }, { status });
async function readImage(data: string) {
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
    return (await worker.recognize(Buffer.from(data, "base64"))).data.text;
  } finally {
    await worker.terminate();
  }
}
export function GET() {
  return Response.json({ provider: null });
}
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length")) > 12000000)
    return fail("Choose a file under 8 MB.", 413);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail(
      "Use up to 50,000 characters or an image or audio file under 8 MB.",
      400,
    );
  const body = parsed.data;
  if (body.sample)
    return Response.json({
      mode: "Sample",
      questions: parseLocal(body.text || sample, body.activeSubjects),
    });
  let text = (body.text || body.pdfText || "").trim();
  const raw = body.imageBase64 || body.audioBase64;
  const data = raw?.replace(/^data:[^;]+;base64,/, "");
  const mimeType =
    body.mimeType ||
    (body.audioBase64
      ? "audio/mpeg"
      : data?.startsWith("iVBOR")
        ? "image/png"
        : "image/jpeg");
  if (!text && !data)
    return fail("No readable questions found. Try pasting the text.");
  if (
    data &&
    (!/^[a-z0-9+/]+=*$/i.test(data) ||
      !!body.audioBase64 !== mimeType.startsWith("audio/"))
  )
    return fail("Invalid file format.", 400);
  if (body.audioBase64)
    return fail("Play your note and enter a transcript to sort it.");
  if (data) {
    try {
      if (!sharedAllowance(req))
        return fail(
          "The scan limit for this network has been reached. Paste the text or try again later.",
          429,
        );
      text = await readImage(data);
    } catch {
      return fail(
        "Could not read the image. Try a clearer PNG or paste the text.",
      );
    }
  }
  const questions = parseLocal(text, body.activeSubjects);
  if (!questions.length)
    return fail("No questions found. Try a clearer scan or paste the text.");
  return Response.json({
    ocrText: data ? text : undefined,
    mode: "Local",
    questions,
  });
}
