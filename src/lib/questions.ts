import { activeSubjects, includeSubjects, lookup } from "./subjects";
import { educate } from "./learning";
import type { Batch, Extracted, Question, Vault } from "./types";
export const kindOf = (q: Question) =>
  q.questionType ??
  (q.options?.length ? "MCQ" : q.marks >= 4 ? "Long" : "Short");
export function toQuestion(
  item: Omit<Extracted, "source"> & { source: "uploaded" | "ai-generated" },
  batchId: string,
  index: number,
): Question {
  const {
    questionText,
    correctAnswer,
    classLevel,
    misconceptionHint,
    ...meta
  } = item;
  delete meta.originalText;
  return educate({
    ...meta,
    id: batchId + "-" + index,
    batchId,
    prompt: questionText,
    grade: classLevel,
    answer: correctAnswer,
    misconception: misconceptionHint,
    concept: item.topic,
  });
}
// Both review undo and vault deletion remove the last item's empty batch.
export function withoutQuestion(data: Vault, id: string): Vault {
  const questions = data.questions.filter((q) => q.id !== id);
  return {
    ...data,
    questions,
    batches: data.batches.filter((b) =>
      questions.some((q) => q.batchId === b.id),
    ),
  };
}

// Keep numbers and statement boundaries significant when matching repeated imports.
export function fingerprint(q: Question) {
  return [
    q.casePassage,
    q.prompt,
    q.assertionReason?.assertion,
    q.assertionReason?.reason,
    ...(q.options ?? []),
  ]
    .map((part) =>
      (part ?? "")
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/^calc\b\.?/, "calculate")
        .replace(/\bresistantce\b/g, "resistance")
        .replace(/\s+/g, "")
        .replace(/[?.!]+$/, ""),
    )
    .join("|");
}
export function duplicateIds(existing: Question[], incoming: Question[]) {
  const seen = new Set(existing.map(fingerprint)),
    duplicates = new Set<string>();
  for (const q of incoming) {
    const key = fingerprint(q);
    if (seen.has(key)) duplicates.add(q.id);
    seen.add(key);
  }
  return duplicates;
}

// Persist the batch only once at least one candidate is accepted.
export function addBatch(data: Vault, batch: Batch, items: Question[]): Vault {
  if (!items.length) return data;
  const subjects = includeSubjects(
    activeSubjects(data),
    items.map((q) => q.subject),
  );
  return {
    ...data,
    subjects,
    questions: [
      ...items.map((q) => ({
        ...q,
        subject: lookup(q.subject, subjects)?.name ?? q.subject,
      })),
      ...data.questions,
    ],
    batches: data.batches.some((b) => b.id === batch.id)
      ? data.batches
      : [batch, ...data.batches],
  };
}
