import { parseLocal } from "./ai";
import { duplicateIds, toQuestion } from "./questions";
import type {
  Difficulty,
  Grade,
  Question,
  Subject,
  QuestionType,
} from "./types";

type Expected = [
  text: string,
  subject: Subject,
  chapter: string,
  marks: number,
  difficulty: Difficulty,
  questionType: QuestionType,
  duplicate?: boolean,
];
interface Fixture {
  name: string;
  grade: Grade;
  input: string;
  expected: Expected[];
}
// Independently labelled outputs. Order matters for repeats within a batch.
export const fixtures: Fixture[] = [
  {
    name: "Accountancy journal entry",
    grade: 11,
    input:
      "Class 11\nJournalise the following transaction: Purchased goods from Ram for Rs. 15,000 on credit and paid Rs. 500 cash for carriage inward.",
    expected: [
      [
        "Journalise the following transaction: Purchased goods from Ram for Rs. 15,000 on credit and paid Rs. 500 cash for carriage inward.",
        "Accountancy",
        "Journal Entries",
        2,
        "Medium",
        "Short",
      ],
    ],
  },
  {
    name: "WhatsApp homework",
    grade: 9,
    input:
      "Class 9\n[18:05] Riya: Q1) Define velocity. [1M]\n• calculate the acceleration from 2 m/s to 8 m/s in 3 s. (3 marks)",
    expected: [
      ["Define velocity.", "Physics", "Motion and Forces", 1, "Easy", "Short"],
      [
        "calculate the acceleration from 2 m/s to 8 m/s in 3 s.",
        "Physics",
        "Motion and Forces",
        3,
        "Medium",
        "Short",
      ],
    ],
  },
  {
    name: "Implicit marks",
    grade: 8,
    input:
      "Grade 8\n1. Solve 3x + 5 = 20.\n2) Define combustion in a chemical reaction.",
    expected: [
      [
        "Solve 3x + 5 = 20.",
        "Mathematics",
        "Linear Equations",
        2,
        "Medium",
        "Short",
      ],
      [
        "Define combustion in a chemical reaction.",
        "Chemistry",
        "Chemical Reactions",
        1,
        "Easy",
        "Short",
      ],
    ],
  },
  {
    name: "Assertion and reason",
    grade: 10,
    input:
      "Class 10\nAssertion (A): An acid turns blue litmus red.\nReason (R): Acids release hydrogen ions in water. [1M]",
    expected: [
      [
        "An acid turns blue litmus red. Acids release hydrogen ions in water.",
        "Chemistry",
        "Acids, Bases and Salts",
        1,
        "Easy",
        "Assertion-Reason",
      ],
    ],
  },
  {
    name: "Wrapped LaTeX numerical",
    grade: 10,
    input:
      "Class 10 Physics\nQ1. Calculate the image distance for a convex lens with\n$f=15\\,\\mathrm{cm}$ and $u=-30\\,\\mathrm{cm}$. (3 marks)",
    expected: [
      [
        "Calculate the image distance for a convex lens with $f=15\\,\\mathrm{cm}$ and $u=-30\\,\\mathrm{cm}$.",
        "Physics",
        "Light",
        3,
        "Medium",
        "Short",
      ],
    ],
  },
  {
    name: "Diagram prompt",
    grade: 8,
    input: "Class 8 Biology\n• Draw a labelled diagram of a plant cell. [5M]",
    expected: [
      [
        "Draw a labelled diagram of a plant cell.",
        "Biology",
        "The Cell",
        5,
        "Hard",
        "Long",
      ],
    ],
  },
  {
    name: "Multi-line choices",
    grade: 11,
    input:
      "Class 11\nWhat is the probability of heads on one fair coin toss?\n(A) 0\n(B) 0.5\n(C) 1\n(D) 2",
    expected: [
      [
        "What is the probability of heads on one fair coin toss?",
        "Mathematics",
        "Probability",
        1,
        "Easy",
        "MCQ",
      ],
    ],
  },
  {
    name: "Mixed past paper",
    grade: 12,
    input:
      "Class 12 Mixed Past Paper\n1) Differentiate $x^3+5x$. [2M]\n2) Case Study: A heterozygous pea plant is crossed with a recessive plant. (a) Predict the genotype ratio. (b) Explain this test cross. [4M]",
    expected: [
      [
        "Differentiate $x^3+5x$.",
        "Mathematics",
        "Differentiation",
        2,
        "Medium",
        "Short",
      ],
      [
        "Case Study: A heterozygous pea plant is crossed with a recessive plant. (a) Predict the genotype ratio. (b) Explain this test cross.",
        "Biology",
        "Heredity",
        4,
        "Hard",
        "Case-Study",
      ],
    ],
  },
  {
    name: "Repeated import",
    grade: 9,
    input:
      "Grade 9\nQ1. DEFINE   velocity! (1 mark)\nQ2. Define speed. (1 mark)",
    expected: [
      [
        "DEFINE velocity!",
        "Physics",
        "Motion and Forces",
        1,
        "Easy",
        "Short",
        true,
      ],
      ["Define speed.", "Physics", "Motion and Forces", 1, "Easy", "Short"],
    ],
  },
  {
    name: "Decimal near-match",
    grade: 11,
    input:
      "Class 11\nCalculate the speed over 2.5 m in 1 s. [3M]\n\nCalculate the speed over 25 m in 1 s. [3M]\n\nCalculate the speed over 2.5 m in 1 s. [3M]",
    expected: [
      [
        "Calculate the speed over 2.5 m in 1 s.",
        "Physics",
        "Motion and Forces",
        3,
        "Medium",
        "Short",
      ],
      [
        "Calculate the speed over 25 m in 1 s.",
        "Physics",
        "Motion and Forces",
        3,
        "Medium",
        "Short",
      ],
      [
        "Calculate the speed over 2.5 m in 1 s.",
        "Physics",
        "Motion and Forces",
        3,
        "Medium",
        "Short",
        true,
      ],
    ],
  },
  {
    name: "Equation and worked key",
    grade: 10,
    input:
      "Class 10 Chemistry\n1. Balance Mg + O₂ → MgO. [2M] Ans: 2Mg + O₂ → 2MgO\n2) Compare solutions of pH 3 and pH 5. [3M]",
    expected: [
      [
        "Balance Mg + O₂ → MgO.",
        "Chemistry",
        "Chemical Reactions",
        2,
        "Medium",
        "Short",
      ],
      [
        "Compare solutions of pH 3 and pH 5.",
        "Chemistry",
        "Acids, Bases and Salts",
        3,
        "Medium",
        "Short",
      ],
    ],
  },
];
const normal = (text: string) => text.trim().replace(/\s+/g, " ");
function content(q: Question) {
  return q.questionType === "Assertion-Reason" && q.assertionReason
    ? q.assertionReason.assertion + " " + q.assertionReason.reason
    : [q.casePassage, q.prompt].filter(Boolean).join(" ");
}
export function runBenchmark(cases = fixtures) {
  const existing: Question[] = [];
  let expected = 0,
    found = 0,
    classified = 0,
    tagged = 0,
    typed = 0,
    repeats = 0,
    detected = 0,
    falseFlags = 0,
    extras = 0,
    elapsed = 0;
  const rows = cases.map((fixture, index) => {
    const start = performance.now();
    const items = parseLocal(fixture.input).map((item, i) =>
      toQuestion(item, "bench-" + index, i),
    );
    const duplicates = duplicateIds(existing, items);
    const ms = performance.now() - start;
    existing.push(...items);
    elapsed += ms;
    // Consume each matching stem once. An extra or a split fragment cannot replace a missing question.
    const remaining = [...items];
    const checks = fixture.expected.map(
      ([
        text,
        subject,
        chapter,
        marks,
        difficulty,
        type,
        duplicate = false,
      ]) => {
        expected++;
        if (duplicate) repeats++;
        const at = remaining.findIndex(
          (q) => normal(content(q)) === normal(text),
        );
        const actual = at < 0 ? undefined : remaining.splice(at, 1)[0];
        const flag = !!actual && duplicates.has(actual.id);
        const category =
          actual?.subject === subject && actual.chapter === chapter;
        const tags =
          actual?.marks === marks && actual.difficulty === difficulty;
        if (actual) found++;
        if (category) classified++;
        if (tags) tagged++;
        const typeMatch =
          actual?.marks === marks && actual.questionType === type;
        if (typeMatch) typed++;
        if (flag && duplicate) detected++;
        if (flag && !duplicate) falseFlags++;
        return {
          text,
          expected: [
            subject,
            chapter,
            marks + "M",
            difficulty,
            type,
            duplicate ? "repeat" : "new",
          ].join(" · "),
          observed: actual
            ? [
                actual.subject,
                actual.chapter,
                actual.marks + "M",
                actual.difficulty,
                actual.questionType,
                flag ? "repeat" : "new",
              ].join(" · ")
            : "Missing",
          ok: category && tags && typeMatch && flag === duplicate,
        };
      },
    );
    extras += remaining.length;
    falseFlags += remaining.filter((q) => duplicates.has(q.id)).length;
    return {
      ...fixture,
      checks,
      extra: remaining.map(content),
      ms,
      ok: !remaining.length && checks.every((c) => c.ok),
    };
  });
  return {
    rows,
    expected,
    found,
    classified,
    tagged,
    typed,
    repeats,
    detected,
    falseFlags,
    extras,
    average: elapsed / cases.length,
  };
}
