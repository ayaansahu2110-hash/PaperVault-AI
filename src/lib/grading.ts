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
// Only apply these rubrics to the matching task, never to arbitrary numbers in prose.
function electricityCredit(q: Question, raw: string) {
  const text = raw
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/Ω|ω|ohms?\b/g, "Ω");
  if (/^(state|define|what is) ohm['’]?s law\b/i.test(q.prompt)) {
    if (/\b(not|never|inversely|incorrect|isn't)\b/.test(text)) return 0;
    const formula = /\bv\s*=\s*i\s*[*×·]?\s*r\b(?!\s*[-+*/])/.test(text);
    const relationship =
      /\bcurrent\b/.test(text) &&
      /voltage|potential difference/.test(text) &&
      /proportional/.test(text);
    if (
      formula ||
      (relationship &&
        /temperature|physical conditions/.test(text) &&
        /constant|fixed|unchanged/.test(text))
    )
      return q.marks;
  }
  if (q.marks !== 3 || !/parallel/i.test(q.prompt)) return;
  // Compare the last result in each chain with the corresponding model quantity.
  // Labels are optional for prose, but an explicit wrong variable is not interchangeable.
  function results(input: string) {
    const values = new Map<string, number>();
    for (const m of input.matchAll(
      /(?:\b(r(?:_?eq)?|i)\s*=\s*(?:[\d. +*/()-]+=\s*)?|(?:=|\bis|\bof)\s*)(-?\d+(?:\.\d+)?)\s*(Ω|a(?:mperes?)?)(?![a-z]|\s*[-+*/=])/gi,
    )) {
      const key = m[3] === "Ω" ? "r" : "i";
      if (!m[1] || m[1][0].toLowerCase() === key) values.set(key, Number(m[2]));
    }
    return values;
  }
  const expected = results(q.answer.replace(/ohms?\b/gi, "Ω")),
    given = results(text);
  if (expected.size === 2 && given.size)
    return (
      Number(expected.get("r") === given.get("r")) +
      2 * Number(expected.get("i") === given.get("i"))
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
  const credit = electricityCredit(q, raw);
  if (credit !== undefined) return credit;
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
