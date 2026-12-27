import type { Attempt, Question } from "./types";

export interface Mistake {
  attemptId: string;
  index: number;
  question: Question;
  response: string;
  started: number;
  score: number;
}
interface Chapter {
  name: string;
  total: number;
  missed: Question[];
}

// Match the report's accuracy metric: only full credit counts as correct.
// Clearing a review item must never rewrite a historical result.
export function progress(attempts: Attempt[] = []) {
  const review: Mistake[] = [];
  const groups = new Map<string, Map<string, Chapter>>();
  for (const attempt of attempts) {
    const mastered = new Set(attempt.mastered);
    attempt.questions.forEach((q, index) => {
      const label = q.subject + " · Class " + q.grade;
      const chapters = groups.get(label) ?? new Map<string, Chapter>();
      const entry = chapters.get(q.chapter) ?? {
        name: q.chapter,
        total: 0,
        missed: [],
      };
      entry.total++;
      const score = attempt.scores[index];
      if (score < q.marks) {
        entry.missed.push(q);
        if (!mastered.has(index))
          review.push({
            attemptId: attempt.id,
            index,
            question: q,
            response: attempt.answers[index] || "",
            started: attempt.started,
            score,
          });
      }
      chapters.set(q.chapter, entry);
      groups.set(label, chapters);
    });
  }
  const mastery = Array.from(groups, ([label, chapters]) => ({
    label,
    chapters: Array.from(chapters.values(), (c) => {
      const correct = c.total - c.missed.length;
      const accuracy = (100 * correct) / c.total;
      const tone = accuracy >= 80 ? "easy" : accuracy >= 50 ? "medium" : "hard";
      return { ...c, correct, accuracy: Math.floor(accuracy), tone };
    }),
  }));
  return { review, mastery };
}

export function markMastered(
  attempts: Attempt[],
  item: Mistake,
  value: boolean,
) {
  return attempts.map((a) => {
    if (a.id !== item.attemptId) return a;
    const mastered = new Set(a.mastered);
    if (value) mastered.add(item.index);
    else mastered.delete(item.index);
    return { ...a, mastered: [...mastered] };
  });
}
