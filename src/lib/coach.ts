import { z } from "zod";
import { subjectName } from "./subjects";
import { blooms, questionTypes, type Vault } from "./types";
import { progress } from "./mastery";
import { addBatch, fingerprint, toQuestion } from "./questions";

export const imageLimit = 5 * 1024 * 1024;
export const photoTypes = ["image/png", "image/jpeg", "image/webp"] as const;
export const starters = [
  "Give me exam revision tips for my weak chapters",
  "Upload a question photo to solve & save",
  "Explain a tough formula with a memory trick",
];
const grade = z.literal([8, 9, 10, 11, 12]);
const label = z.string().trim().min(1).max(500);
const text = z.string().trim().min(1).max(8000);
const weak = z.object({
  subject: subjectName,
  chapter: label,
  topic: label,
  count: z.int().positive(),
});
export const coachInput = z
  .object({
    mode: z.enum(["coach", "solve"]).default("coach"),
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          content: z.string().trim().max(8000),
        }),
      )
      .max(16),
    studentContext: z.object({
      classLevel: grade,
      board: z.enum(["CBSE", "ICSE", "State Board"]),
      activeSubjects: z.array(subjectName).max(500),
      weakChapters: z.array(weak).max(3).default([]),
    }),
    currentPage: z.string().max(512).optional(),
    imageBase64: z.string().min(1).optional(),
    imageMimeType: z.enum(photoTypes).optional(),
  })
  .refine(
    (v) =>
      !!v.imageBase64 === !!v.imageMimeType &&
      (!!v.imageBase64 ||
        (v.messages.at(-1)?.role === "user" && !!v.messages.at(-1)?.content)),
  );
export type CoachInput = z.infer<typeof coachInput>;
export type Mode = CoachInput["mode"];
export const capture = z
  .object({
    questionText: text,
    subject: subjectName,
    chapter: label,
    topic: label,
    classLevel: grade,
    marks: z.literal([1, 2, 3, 4, 5]),
    difficulty: z.enum(["Easy", "Medium", "Hard"]),
    questionType: z.enum(questionTypes),
    bloomLevel: z.enum(blooms),
    prerequisiteConcepts: z.array(label),
    socraticHints: z.tuple([text, text]),
    misconceptionHint: text,
    modelAnswer: z.string().max(8000),
    explanation: text,
    markingRubric: z.array(text),
    options: z.array(text).optional(),
    casePassage: text.optional(),
    assertionReason: z.object({ assertion: text, reason: text }).optional(),
  })
  .refine(
    (q) =>
      (q.questionType !== "MCQ" || (q.options?.length ?? 0) >= 2) &&
      (q.questionType !== "Assertion-Reason" || !!q.assertionReason),
  );
export const coachReply = z.object({
  replyMarkdown: text,
  studyTip: text.optional(),
  detectedQuestion: capture.optional(),
  moreQuestions: z.array(capture).max(4).optional(),
});
export type CoachReply = z.infer<typeof coachReply>;
export type Capture = z.infer<typeof capture>;

// Send only counts and topic names, never attempt records or student answers.
export function weakChapters(data: Vault) {
  const groups = new Map<string, z.infer<typeof weak>>();
  for (const { question: q } of progress(data.attempts).review) {
    const key = JSON.stringify([q.subject, q.chapter]);
    const prev = groups.get(key);
    if (prev) prev.count++;
    else
      groups.set(key, {
        subject: q.subject,
        chapter: q.chapter.slice(0, 500),
        topic: q.topic.slice(0, 500),
        count: 1,
      });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 3);
}

export function fromCapture({ modelAnswer, ...item }: Capture, id: string) {
  return toQuestion(
    { ...item, correctAnswer: modelAnswer, source: "uploaded" },
    id,
    0,
  );
}
export function findCapture(vault: Vault, item: Capture) {
  const key = fingerprint(fromCapture(item, "coach"));
  return vault.questions.find((q) => fingerprint(q) === key);
}
export function saveCapture(vault: Vault, item: Capture, photo: boolean) {
  if (findCapture(vault, item)) return vault;
  const id = crypto.randomUUID();
  return addBatch(
    vault,
    {
      id,
      kind: photo ? "image" : "text",
      createdAt: new Date().toISOString(),
      name: photo ? "Study Coach photo" : "Study Coach question",
    },
    [fromCapture(item, id)],
  );
}

export function explain(q: Capture, solve: boolean) {
  if (!solve)
    return (
      "Think first · " +
      q.socraticHints[0] +
      "\n\nNext step · " +
      q.socraticHints[1]
    );
  if (!q.modelAnswer)
    return (
      "I can classify this question, but I don’t have a verified solution yet.\n\n" +
      q.socraticHints.join("\n") +
      "\n\nCheck your textbook before adding an answer in the Vault."
    );
  const result = /^[-+0-9xVIR =/.]+$/.test(q.modelAnswer)
    ? "$" + q.modelAnswer + "$"
    : q.modelAnswer;
  const steps = q.explanation
    .split(/\n|(?<=\.)\s+/)
    .filter(Boolean)
    .map((line, i) => i + 1 + ". " + line)
    .join("\n");
  return (
    steps +
    "\n\nFinal answer · " +
    result +
    "\n\nCommon mistake · " +
    q.misconceptionHint
  );
}
