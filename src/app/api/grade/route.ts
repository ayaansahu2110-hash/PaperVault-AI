import { z } from "zod";
const text = z.string().trim().min(1).max(12000);
const requestSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        question: text,
        response: text,
        model: text,
        rubric: z.array(text).min(1).max(24),
        marks: z.int().min(1).max(5),
      }),
    )
    .min(1)
    .max(80),
});
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length")) > 400000)
    return Response.json({ error: "Paper too large." }, { status: 413 });
  const input = requestSchema.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return Response.json(
      { error: "Invalid grading request." },
      { status: 400 },
    );
  // Legacy clients expect this response and retain their local rubric scores.
  return Response.json({ mode: "Offline" });
}
