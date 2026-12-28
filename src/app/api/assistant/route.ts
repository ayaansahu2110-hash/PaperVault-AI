import sharp from "sharp";
import { coachInput, coachReply, imageLimit } from "@/lib/coach";
import { respond } from "@/lib/coachEngine";
import { readImage } from "@/lib/ocr";
import { sharedAllowance } from "@/lib/rateLimit";

export const runtime = "nodejs";
const maxBody = Math.ceil(imageLimit / 3) * 4 + 512 * 1024;
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => reply({ error }, status);

// Enforce a streaming cap even when Content-Length is absent.
async function payload(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBody) {
      await reader.cancel();
      return false;
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function POST(req: Request) {
  if (!sharedAllowance(req))
    return fail(
      "This network has reached its hourly limit. Try again later.",
      429,
    );
  if (Number(req.headers.get("content-length")) > maxBody)
    return fail("Choose an image up to 5 MB.", 413);
  const body = await payload(req).catch(() => null);
  if (body === false) return fail("Choose an image up to 5 MB.", 413);
  const parsed = coachInput.safeParse(body);
  if (!parsed.success)
    return fail(
      "Check your message and class. Attach a PNG, JPEG or WebP image.",
    );
  const input = parsed.data;
  if (input.currentPage?.split(/[?#]/)[0] === "/test/run")
    return fail("Study Coach paused during timed exam", 403);
  let scan: string | undefined;
  if (input.imageBase64 && input.imageMimeType) {
    const raw = input.imageBase64.replace(
      "data:" + input.imageMimeType + ";base64,",
      "",
    );
    if (raw.length > 4 * Math.ceil(imageLimit / 3))
      return fail("Choose an image up to 5 MB.", 413);
    const data = Buffer.from(raw, "base64");
    if (data.length > imageLimit)
      return fail("Choose an image up to 5 MB.", 413);
    if (!data.length || data.toString("base64") !== raw)
      return fail("Invalid photo encoding.");
    let png: Buffer;
    try {
      const image = sharp(data, { limitInputPixels: 24000000 });
      const info = await image.metadata();
      if (
        "image/" + info.format !== input.imageMimeType ||
        (info.pages ?? 1) > 1
      )
        return fail("Use a still photo that matches its file type.");
      png = await image
        .rotate()
        .resize({
          width: 2400,
          height: 3000,
          fit: "inside",
          withoutEnlargement: true,
        })
        .flatten({ background: "white" })
        .withMetadata({ density: 300 })
        .png()
        .toBuffer();
    } catch {
      return fail("Choose a readable PNG, JPEG or WebP under 24 megapixels.");
    }
    try {
      scan = (await readImage(png)).slice(0, 16000).trim();
    } catch {
      scan = "";
    }
  }
  try {
    return reply(coachReply.parse(respond(input, scan)));
  } catch {
    return reply({
      replyMarkdown:
        "I couldn’t separate that question. Try one shorter question or a closer crop.",
    });
  }
}
