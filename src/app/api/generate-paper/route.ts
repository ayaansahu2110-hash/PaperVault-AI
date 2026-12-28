import { z } from "zod";
import {
  assignments,
  availableBooks,
  defaults,
  difficulty,
  quotas,
  styleSchema,
  type PaperStyle,
} from "@/lib/paperStyle";
import { subjectName, subjectSchema } from "@/lib/subjects";
import { localQuestion } from "@/lib/localPaper";
const grade = z.union([
  z.literal(8),
  z.literal(9),
  z.literal(10),
  z.literal(11),
  z.literal(12),
]);
const generationInput = styleSchema.partial().extend({
  subject: subjectName.optional(),
  classLevel: grade.optional(),
  subjectConfig: subjectSchema.optional(),
  paperSize: z.int().min(1).max(80).optional(),
  slots: z
    .array(
      z
        .strictObject({
          grade,
          assertion: z.boolean().optional(),
          subject: subjectName,
          chapter: z.string().trim().min(1).max(160),
          marks: z.union([
            z.literal(1),
            z.literal(2),
            z.literal(3),
            z.literal(4),
            z.literal(5),
          ]),
          difficulty: z.enum(["Easy", "Medium", "Hard"]),
        })
        .refine((s) => !s.assertion || s.marks === 1),
    )
    .min(1)
    .max(80),
});
export async function POST(req: Request) {
  const parsed = generationInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invalid paper settings." }, { status: 400 });
  const {
    slots,
    subject,
    classLevel,
    subjectConfig,
    paperSize = slots.length,
    ...requested
  } = parsed.data;
  const style: PaperStyle = {
    ...defaults,
    ...requested,
    difficultyTier: requested.difficultyTier ?? slots[0].difficulty,
  };
  const q = quotas(paperSize, style);
  const invalid =
    style.source === "vault" ||
    paperSize < slots.length ||
    Math.max(q.pyq, q.aligned) > slots.length ||
    (style.source === "ai" && paperSize !== slots.length) ||
    slots.some(
      (s) =>
        s.subject !== (subject ?? slots[0].subject) ||
        s.grade !== (classLevel ?? slots[0].grade) ||
        (subjectConfig && subjectConfig.name !== s.subject) ||
        (requested.difficultyTier &&
          difficulty(style.difficultyTier) !== s.difficulty) ||
        style.bookPreferences.selectedBooks.some(
          (b) => !availableBooks(s.subject, s.grade, subjectConfig).includes(b),
        ),
    );
  if (invalid)
    return Response.json(
      {
        error:
          "Check tier, paper size and reference books for this subject and class.",
      },
      { status: 400 },
    );
  const tags = assignments(
    style,
    slots.length,
    paperSize,
    slots.map((s) => s.marks),
  );
  const planned = slots.map((s, i) => ({
    ...s,
    ...tags[i],
    difficultyTier: requested.difficultyTier ?? s.difficulty,
  }));
  try {
    const seed = Math.floor(Math.random() * 100);
    const seen = new Set<string>();
    const recent = new Map<string, string[]>();
    const questions = planned.map((s, i) => {
      for (let attempt = 0; attempt < 100; attempt++) {
        const q = localQuestion(s, i + attempt, seed);
        const key = [
          q.casePassage,
          q.prompt,
          q.assertionReason?.assertion,
        ].join("|");
        const families = recent.get(s.chapter) ?? [];
        if (
          s.subject === "Mathematics" &&
          attempt < 12 &&
          families.includes(q.concept)
        )
          continue;
        if (!seen.has(key)) {
          recent.set(s.chapter, [...families.slice(-3), q.concept]);
          seen.add(key);
          return q;
        }
      }
      throw Error("This chapter needs a smaller paper for distinct questions.");
    });
    return Response.json({
      questions,
      mode: "local practice questions",
    });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Generation unavailable." },
      { status: 422 },
    );
  }
}
