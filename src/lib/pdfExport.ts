import { solution } from "./grading";
import type { Paper, Question } from "./types";
// Keep printable labels separate from the exam snapshot and its deadline.
export function printDefaults(paper: Paper, now = new Date()) {
  const first = paper.questions[0];
  return {
    school: "",
    title: "Board Practice Paper",
    grade: String(first.grade),
    subject: first.subject as string,
    minutes: String(paper.minutes),
    date: [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-"),
  };
}
export function printDate(iso: string) {
  return iso
    ? new Date(iso + "T12:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
}
export function sections(paper: Paper) {
  const labels = [
    paper.questions.some((q) => q.questionType === "Assertion-Reason")
      ? "Multiple choice and assertion–reason"
      : "Multiple choice",
    "Short answer",
    "Structured response",
    "Long answer",
    paper.questions.some(
      (q) => q.marks === 4 && q.questionType !== "Case-Study",
    )
      ? "Competency questions"
      : "Case-Study",
  ];
  return labels
    .map((label, index) => {
      const questions = paper.questions
        .map((q, i) => ({ q, no: i + 1 }))
        .filter(({ q }) => q.marks === [1, 2, 3, 5, 4][index]);
      const marks = [...new Set(questions.map((x) => x.q.marks))];
      const title =
        index === 0 && questions.some((x) => !x.q.options?.length)
          ? "Objective and very short answer"
          : label;
      return {
        title: "Section " + String.fromCharCode(65 + index) + " · " + title,
        marks: marks.join(" or ") + " mark" + (index ? "s" : "") + " each",
        questions,
      };
    })
    .filter((s) => s.questions.length);
}
export function answerLine(q: Question) {
  const answer = solution(q);
  if (!answer) return "Teacher review required. No verified answer saved.";
  const i = q.options?.indexOf(answer) ?? -1;
  return (i >= 0 ? "(" + String.fromCharCode(65 + i) + ") " : "") + answer;
}
export async function printPaper() {
  await document.fonts.ready;
  window.print();
}
