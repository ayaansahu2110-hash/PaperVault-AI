import { equivalent, writtenCredit, hasErrorRubric } from "./answerMatch";
import type { Exam, Question, Attempt } from "./types";
// Keep signs, decimal points, units and case significant in equations.
function normalize(s: string) {
  return s.trim().replace(/[−–]/g, "-").replace(/\s+/g, " ").replace(/\.$/, "");
}
export function solution(q: Question) {
  const raw = normalize(q.answer);
  if (!q.options?.length) return q.answer.trim();
  const exact = q.options.find((o) => normalize(o) === raw);
  if (exact) return exact;
  const letter = raw.match(/^(?:option\s*)?\(?([a-z])\)?(?:[.):\s]|$)/i);
  if (
    letter &&
    q.options[letter[1].toUpperCase().charCodeAt(0) - 65] &&
    (!raw.includes(" ") || /^(option |\(?[a-z][.):])/i.test(raw))
  )
    return q.options[letter[1].toUpperCase().charCodeAt(0) - 65];
  return (
    q.options.find((o) => normalize(o) === raw || raw.startsWith(o + " (")) ||
    raw
  );
}
function grade(q: Question, raw: string, self?: number) {
  if (!raw.trim()) return 0;
  if (!q.options?.length && self !== undefined)
    return Math.min(q.marks, Math.max(0, self));
  const answer = normalize(solution(q)),
    given = normalize(raw);
  if (!answer) return 0;
  if (!q.options?.length && hasErrorRubric(q))
    return writtenCredit(q, answer, given);
  if (given === answer) return q.marks;
  if (q.options?.length) return 0;
  return equivalent(q, answer, given)
    ? q.marks
    : writtenCredit(q, answer, given);
}
export function finish(exam: Exam): Attempt {
  return {
    ...exam,
    elapsed: Math.min(
      exam.minutes * 60,
      Math.max(0, Math.floor((Date.now() - exam.started) / 1000)),
    ),
    scores: exam.questions.map((q, i) =>
      grade(q, exam.answers[i] || "", exam.self[i]),
    ),
  };
}
export const earned = (a: Attempt) => a.scores.reduce((m, n) => m + n, 0);
