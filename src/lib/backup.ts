import { styleSchema, tiers } from "./paperStyle";
import { z } from "zod";
import {
  activeSubjects,
  defaultSubjects,
  includeSubjects,
  subjectKey,
  subjectList,
  subjectName,
  subjectSchema,
} from "./subjects";
import { blooms, questionTypes, type Vault, type Question } from "./types";
import { writtenCredit } from "./answerMatch";
import { educate } from "./learning";
import { seedData } from "./seedData";
const text = z.string().trim().min(1),
  id = text
    .max(250)
    .refine((s) => !["__proto__", "constructor", "prototype"].includes(s)),
  integer = z.int().nonnegative(),
  index = z.string().regex(/^(0|[1-9]\d*)$/);
const question = z
  .strictObject({
    id,
    batchId: id,
    pyqTag: text.max(110).optional(),
    bookSource: text.max(110).optional(),
    difficultyTier: z.enum(tiers).optional(),
    grade: z.literal([8, 9, 10, 11, 12]),
    subject: subjectName,
    chapter: text,
    topic: text,
    concept: text,
    prompt: text,
    marks: z.int().min(1).max(5),
    difficulty: z.enum(["Easy", "Medium", "Hard"]),
    answer: z.string(),
    misconception: z.string(),
    options: z.array(text).optional(),
    explanation: z.string().optional(),
    selected: z.boolean().optional(),
    source: z.enum(["uploaded", "ai-generated"]).optional(),
    questionType: z.enum(questionTypes).optional(),
    bloomLevel: z.enum(blooms).optional(),
    prerequisiteConcepts: z.array(text).optional(),
    socraticHints: z.tuple([text, text]).optional(),
    assertionReason: z
      .strictObject({ assertion: text, reason: text })
      .optional(),
    casePassage: text.optional(),
    markingRubric: z.array(text).optional(),
  })
  .refine((q) => q.questionType !== "MCQ" || (q.options?.length ?? 0) >= 2)
  .refine((q) => q.questionType !== "Assertion-Reason" || !!q.assertionReason)
  .transform(educate);
const shape = {
  subjectConfig: subjectSchema.optional(),
  style: styleSchema.optional(),
  title: text,
  origin: text,
  minutes: z.int().positive().max(1440),
  questions: z.array(question).min(1).max(500),
  alternatives: z.record(index, question).optional(),
};
function pairs(p: z.output<typeof paperBase>) {
  return Object.entries(p.alternatives ?? {}).every(([k, q]) => {
    const other = p.questions[+k];
    return (
      other?.chapter === q.chapter &&
      other.marks === q.marks &&
      other.grade === q.grade &&
      other.subject === q.subject &&
      [3, 5].includes(q.marks)
    );
  });
}
const paperBase = z.strictObject(shape);
export const paperSchema = paperBase.refine(pairs);
const hints = z.record(index, integer.max(3));
const exam = z.strictObject({
  ...shape,
  id,
  started: integer,
  answers: z.record(index, z.string()),
  flags: z.array(integer),
  visited: z.array(integer),
  current: integer,
  self: z.record(index, z.number().nonnegative()),
  hints: hints.optional(),
  reviewHints: hints.optional(),
});
function valid(e: z.output<typeof exam>) {
  return (
    pairs(e) &&
    [
      e.current,
      ...e.flags,
      ...e.visited,
      ...Object.keys(e.answers).map(Number),
    ].every((i) => i < e.questions.length) &&
    Object.entries(e.self).every(([i, n]) => n <= e.questions[+i]?.marks)
  );
}
const attempt = exam
  .extend({
    gradingMode: z
      .enum(["Gemini", "OpenAI", "Offline", "Local fallback"])
      .optional(),
    elapsed: integer,
    scores: z.array(z.number().nonnegative()),
    mastered: z.array(integer).optional(),
    demo: z.boolean().optional(),
  })
  .refine(valid)
  .refine(
    (a) =>
      a.scores.length === a.questions.length &&
      a.scores.every((s, i) => s <= a.questions[i].marks),
  );
function unique(rows: { id: string }[]) {
  return new Set(rows.map((r) => r.id)).size === rows.length;
}
const schema = z.strictObject({
  subjects: subjectList.optional(),
  questions: z.array(question).refine(unique),
  batches: z
    .array(
      z.strictObject({
        id,
        name: text,
        kind: z.enum(["pdf", "image", "voice", "text"]),
        createdAt: z.iso.datetime(),
      }),
    )
    .refine(unique),
  attempts: z.array(attempt).refine(unique).optional(),
  active: exam.refine(valid).optional(),
  demoDismissed: z.boolean().optional(),
  studyHints: z.record(id, integer.max(3)).optional(),
  curriculum: z.literal(2).optional(),
});
export function migrate(value: unknown, backup = false): Vault {
  const parsed = backup
    ? schema
        .extend({ version: z.literal(1), exportedAt: z.iso.datetime() })
        .parse(value)
    : schema.parse(value);
  // Some portable exports omit batch metadata. Reconstruct only referenced IDs.
  if (backup && "exportedAt" in parsed && !parsed.batches.length) {
    for (const id of new Set(parsed.questions.map((q) => q.batchId)))
      parsed.batches.push({
        id,
        name: "Imported questions",
        kind: "text",
        createdAt: String(parsed.exportedAt),
      });
  }
  const batchIds = new Set(parsed.batches.map((b) => b.id));
  if (backup && parsed.questions.some((q) => !batchIds.has(q.batchId)))
    throw Error("Missing batch");
  const data: Vault = {
    subjects: parsed.subjects?.length
      ? parsed.subjects
      : includeSubjects(
          defaultSubjects,
          parsed.questions.map((q) => q.subject),
        ),
    questions: parsed.questions.map((q) =>
      /^calc(?:ulate)? resistan(?:t)?ce of a resistor carrying 250\s*mA across 3\s*V[?.!]?$/i.test(
        q.prompt.trim(),
      )
        ? {
            ...q,
            prompt:
              "Calculate resistance of a resistor carrying 250 mA across 3 V.",
            misconception:
              "Convert 250 mA to 0.25 A before applying Ohm’s law.",
          }
        : q,
    ),
    batches: parsed.batches,
    active: parsed.active,
    attempts: parsed.attempts,
    studyHints: parsed.studyHints,
    demoDismissed: parsed.demoDismissed,
    curriculum: 2,
  };
  // Repair only the known generated rectangle wording and historical AP false zero. Preserve self-assessment.
  for (const attempt of data.attempts ?? []) {
    attempt.questions.forEach((q, i) => {
      if (
        q.prompt.startsWith("A rectangle has area") &&
        q.misconception === "A negative width cannot describe the garden."
      )
        q.misconception =
          "A rectangle’s width must be positive. Reject the negative root.";
      if (
        q.marks === 5 &&
        q.answer.startsWith("126. The proposed result is 3 too high") &&
        attempt.scores[i] === 0 &&
        attempt.self[i] === undefined
      ) {
        if (attempt.demo)
          attempt.answers[i] = "129. The reported sum is correct.";
        else if (writtenCredit(q, q.answer, attempt.answers[i] ?? "") === 5)
          attempt.scores[i] = 5;
      }
    });
  }
  if (
    !backup &&
    !parsed.curriculum &&
    !data.batches.some((b) => b.id === "extension")
  ) {
    const seed = seedData();
    data.questions.push(
      ...seed.questions.filter(
        (q) =>
          q.batchId === "extension" &&
          !data.questions.some((i) => i.id === q.id),
      ),
    );
    data.batches.push(...seed.batches.filter((b) => b.id === "extension"));
  }
  return data;
}
export function mergeVault(a: Vault, b: Vault): Vault {
  function combine<T extends { id: string }>(x: T[], y: T[]) {
    const ids = new Set(x.map((r) => r.id));
    return [...x, ...y.filter((r) => !ids.has(r.id))];
  }
  const subjects = [...activeSubjects(a)];
  for (const s of b.subjects ?? []) {
    if (subjects.some((c) => subjectKey(s.name) === subjectKey(c.name)))
      continue;
    subjects.push(
      subjects.some((c) => s.id === c.id)
        ? { ...s, id: crypto.randomUUID() }
        : s,
    );
  }
  const reconcile = (q: Question) => ({
    ...q,
    subject:
      subjects.find((c) => subjectKey(c.name) === subjectKey(q.subject))
        ?.name ?? q.subject,
  });
  function reconcilePaper<T extends import("./types").Paper>(p: T): T {
    const subjectConfig = p.subjectConfig
      ? (subjects.find(
          (c) => subjectKey(c.name) === subjectKey(p.subjectConfig!.name),
        ) ?? p.subjectConfig)
      : undefined;
    return {
      ...p,
      subjectConfig,
      questions: p.questions.map(reconcile),
      alternatives:
        p.alternatives &&
        Object.fromEntries(
          Object.entries(p.alternatives).map(([key, q]) => [key, reconcile(q)]),
        ),
    };
  }
  return {
    ...a,
    subjects,
    questions: combine(a.questions, b.questions.map(reconcile)),
    batches: combine(a.batches, b.batches),
    attempts: combine(
      a.attempts ?? [],
      (b.attempts ?? []).map(reconcilePaper),
    ).sort((x, y) => y.started - x.started),
    active: a.active ?? (b.active && reconcilePaper(b.active)),
    studyHints: { ...b.studyHints, ...a.studyHints },
  };
}
