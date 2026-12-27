import { blooms, type Attempt } from "./types";
export function cognitiveProfile(attempts: Attempt[]) {
  const rows = attempts.flatMap((a) =>
    a.questions.map((q, i) => ({
      level: q.bloomLevel,
      correct: a.scores[i] === q.marks,
    })),
  );
  const stats = blooms.map((level) => {
    const all = rows.filter((r) => r.level === level);
    return {
      level,
      p: all.length
        ? Math.floor((100 * all.filter((r) => r.correct).length) / all.length)
        : null,
    };
  });
  return stats;
}
export function independence(a: Attempt) {
  const counts = [0, 0, 0, 0];
  // 120 is divisible by twice every supported mark value. Keep half-marks and hint weights exact until the final division.
  let credit = 0;
  a.questions.forEach((q, i) => {
    const level = a.hints?.[i] ?? 0;
    counts[level]++;
    credit += ((a.scores[i] * 120) / q.marks) * (4 - level);
  });
  return {
    counts,
    score: a.questions.length
      ? Math.round((100 * credit) / (480 * a.questions.length))
      : 0,
  };
}
