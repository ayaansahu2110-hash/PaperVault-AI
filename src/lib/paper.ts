import { lookup, type SubjectConfig } from "./subjects";
import { rubric } from "./learning";
import type {
  Attempt,
  Difficulty,
  Exam,
  Grade,
  Paper,
  Question,
  Subject,
} from "./types";
import {
  defaults,
  tiers,
  quotas,
  difficulty,
  tierLevels,
  type Tier,
  type PaperStyle,
  type Assignment,
} from "./paperStyle";
import { localQuestion } from "./localPaper";
export const levels: Difficulty[] = ["Easy", "Medium", "Hard"];
export const mixes = tiers;
export type Mix = Tier | "Balanced" | "Easy Warmup" | "Board Standard";
const catalogue: Record<string, string[]> = {
  Mathematics: [
    "Linear Equations",
    "Linear Equations",
    "Quadratic Equations",
    "Arithmetic Progressions",
    "Differentiation",
  ],
  Physics: ["Motion", "Motion", "Electricity", "Motion", "Electricity"],
  Chemistry: [
    "Chemical Reactions",
    "Chemical Reactions",
    "Chemical Reactions",
    "Mole Concept",
    "Chemical Kinetics",
  ],
  Biology: [
    "Cell Division",
    "Cell Division",
    "Life Processes",
    "Life Processes",
    "Heredity",
  ],
};
export function chaptersFor(
  grade: Grade,
  subject: Subject,
  config?: SubjectConfig,
) {
  if (!Object.hasOwn(catalogue, subject))
    return (config ?? lookup(subject))?.suggestedChapters ?? [];
  const ten: Record<string, string[]> = {
    Mathematics: ["Quadratic Equations", "Arithmetic Progressions"],
    Physics: ["Electricity", "Light"],
    Chemistry: ["Chemical Reactions", "Acids, Bases and Salts"],
    Biology: ["Life Processes", "Heredity"],
  };
  return grade === 10 ? ten[subject] : [catalogue[subject][grade - 8]];
}
export type Slot = Assignment & {
  difficultyTier?: Tier;
  assertion?: boolean;
  grade: Grade;
  subject: Subject;
  chapter: string;
  marks: number;
  difficulty: Difficulty;
};
export type Settings = Partial<Omit<PaperStyle, "difficultyTier">> & {
  grade: Grade;
  subject: Subject;
  subjectConfig?: SubjectConfig;
  chapters: string[];
  mix: Mix;
  target: number;
  count: boolean;
  mixed: boolean;
  blueprint?: boolean;
  choice?: boolean;
};
export const total = (qs: Question[]) => qs.reduce((n, q) => n + q.marks, 0);
export const clock = (n: number) =>
  [Math.floor(n / 60), n % 60].map((x) => String(x).padStart(2, "0")).join(":");
export function makePaper(
  title: string,
  questions: Question[],
  origin: string,
): Paper {
  return {
    title,
    questions,
    origin,
    minutes: Math.ceil(total(questions) * 2.25),
  };
}
export function start(paper: Paper): Exam {
  return {
    ...paper,
    id: crypto.randomUUID(),
    started: Date.now(),
    hints: {},
    answers: {},
    flags: [],
    current: 0,
    visited: [0],
    self: {},
  };
}
export function paperOptions(s: Settings): PaperStyle {
  const source = s.source ?? (s.mixed ? "mixed" : "vault");
  const difficultyTier =
    s.mix === "Balanced" || s.mix === "Board Standard"
      ? "Medium"
      : s.mix === "Easy Warmup"
        ? "Easy"
        : s.mix;
  return {
    difficultyTier,
    board: s.board ?? "CBSE",
    source,
    pyqConfig:
      source === "vault"
        ? defaults.pyqConfig
        : (s.pyqConfig ?? defaults.pyqConfig),
    bookPreferences:
      source === "vault"
        ? defaults.bookPreferences
        : (s.bookPreferences ?? defaults.bookPreferences),
  };
}
function rank(pool: Question[], tier: Tier) {
  const score = (q: Question) =>
    Number(q.difficulty === difficulty(tier)) * 2 +
    Number(tierLevels[tier].includes(q.bloomLevel)) +
    Number(q.difficultyTier === tier);
  return pool.sort((a, b) => score(b) - score(a));
}
// Descending updates prevent reusing a saved question in the same subset.
function subset(pool: Question[], target: number) {
  const paths = new Map<number, Question[]>([[0, []]]);
  for (const q of pool) {
    for (let sum = target; sum >= q.marks; sum--) {
      const prev = paths.get(sum - q.marks);
      if (prev && !paths.has(sum)) paths.set(sum, [...prev, q]);
    }
    if (paths.has(target)) break;
  }
  return paths.get(target);
}
const choices: Record<string, string[]> = {
  "math-3": ["−4", "4", "−3", "7"],
  "physics-0": ["3 Ω", "6 Ω", "12 Ω", "0.5 Ω"],
  "chem-0": [
    "4Fe + 3O₂ → 2Fe₂O₃",
    "2Fe + 3O₂ → Fe₂O₃",
    "Fe + O₂ → Fe₂O₃",
    "4Fe + O₂ → 2Fe₂O₃",
  ],
};
export function prepare(q: Question): Question {
  const options = choices[q.id];
  if (
    options &&
    q.marks === 1 &&
    !q.options?.length &&
    q.answer.includes(
      options[{ "math-3": 0, "physics-0": 2, "chem-0": 0 }[q.id] ?? 0],
    )
  )
    return {
      ...q,
      options,
      questionType: "MCQ",
      explanation: q.answer,
      answer: options[q.id === "physics-0" ? 2 : 0],
    };
  return q;
}
export function plan(settings: Settings, items: Question[]) {
  const { count, target, grade, subject, chapters } = settings;
  const style = paperOptions(settings),
    mixed = style.source !== "vault",
    tier = style.difficultyTier;
  const saved: Question[] = [],
    slots: Slot[] = [];
  const pool = rank(
    items
      .filter(
        (q) =>
          q.grade === grade &&
          q.subject === subject &&
          chapters.includes(q.chapter),
      )
      .map(prepare),
    tier,
  );
  if (
    !Number.isInteger(target) ||
    target < 1 ||
    target > 80 ||
    !chapters.length
  )
    return {
      saved,
      slots,
      error: "Choose chapters and a target between 1 and 80.",
    };
  if (!mixed && (!settings.blueprint || count)) {
    const exact = count ? pool.slice(0, target) : subset(pool, target);
    if (!exact || (count && exact.length < target))
      return {
        saved,
        slots,
        error:
          "These folders cannot make the exact target. Choose a smaller question count or allow generated questions.",
      };
    return { saved: exact, slots, error: "" };
  }

  // Each complete block is exactly 20 marks. Spread chapters across sections.
  const marks = count
    ? Array.from(
        { length: target },
        (_, i) => [1, 2, 3, 5, 1, 2, 3, 1, 2][i % 9],
      )
    : Array.from({ length: target / 20 }, () =>
        settings.blueprint
          ? [1, 2, 3, 1, 2, 5, 1, 1, 4]
          : [1, 2, 3, 1, 2, 5, 1, 2, 3],
      ).flat();
  if (settings.blueprint && !count && target === 80)
    marks.splice(
      0,
      marks.length,
      ...Array(20).fill(1),
      ...Array(5).fill(2),
      ...Array(6).fill(3),
      ...Array(4).fill(5),
      ...Array(3).fill(4),
    );
  const assertion = (i: number) =>
    !!settings.blueprint && !count && (i === 0 || (target === 80 && i === 19));
  const limits = quotas(marks.length, style);
  const savedLimit =
    style.source === "ai"
      ? 0
      : marks.length - Math.max(limits.pyq, limits.aligned);
  const eligible = (q: Question, i: number) =>
    count ||
    (q.marks === marks[i] &&
      (!mixed || q.marks !== 1 || !!q.options?.length) &&
      (!settings.blueprint ||
        (q.marks === 4
          ? q.questionType === "Case-Study" && !!q.casePassage
          : q.marks === 1
            ? !!q.options?.length &&
              (!mixed ||
                q.questionType === (assertion(i) ? "Assertion-Reason" : "MCQ"))
            : !q.options?.length &&
              q.questionType === (q.marks === 5 ? "Long" : "Short"))));
  for (let i = 0; i < marks.length; i++) {
    const chapter = chapters[i % chapters.length];
    const level = difficulty(tier);
    const k =
      saved.length >= savedLimit
        ? -1
        : pool.findIndex(
            (q) =>
              q.chapter === chapter &&
              eligible(q, i) &&
              (!mixed ||
                settings.mix === "Balanced" ||
                (q.difficulty === level &&
                  tierLevels[tier].includes(q.bloomLevel) &&
                  (tier !== "Challenge" || q.difficultyTier === "Challenge") &&
                  (!q.pyqTag || style.pyqConfig.mode === "off") &&
                  (!q.bookSource || !limits.aligned))),
          );
    if (k >= 0) saved.push(...pool.splice(k, 1));
    else
      slots.push({
        chapter,
        grade,
        subject,
        difficulty: level,
        difficultyTier: tier,
        marks: marks[i],
        ...(assertion(i) ? { assertion: true } : {}),
      });
  }
  if (!mixed && slots.length)
    return {
      saved,
      slots,
      error:
        "This blueprint needs more questions. Enable generation or use a custom count.",
    };
  return { saved, slots, error: "" };
}
export async function assemble(settings: Settings, items: Question[]) {
  const { saved, slots, error } = plan(settings, items);
  const style = paperOptions(settings);
  if (error) throw Error(error);
  let origin = "Saved vault";
  if (slots.length) {
    const res = await fetch("/api/generate-paper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...style,
        subject: settings.subject,
        classLevel: settings.grade,
        subjectConfig: settings.subjectConfig && {
          ...settings.subjectConfig,
          defaultBooks: style.bookPreferences.selectedBooks,
          suggestedChapters: undefined,
        },
        paperSize: saved.length + slots.length,
        slots: slots.map(
          ({ chapter, grade, subject, marks, difficulty, assertion }) => ({
            chapter,
            grade,
            subject,
            marks,
            difficulty,
            assertion,
          }),
        ),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.error || "Could not build this paper.");
    origin = [
      saved.length ? saved.length + " saved" : "",
      slots.length + " " + data.mode,
    ]
      .filter(Boolean)
      .join(" · ");
    saved.push(...data.questions);
  }
  const order = [1, 2, 3, 5, 4];
  const paper = makePaper(
    "Class " + settings.grade + " · " + settings.subject,
    saved.sort((a, b) => order.indexOf(a.marks) - order.indexOf(b.marks)),
    origin,
  );
  paper.style = style;
  if (settings.subjectConfig)
    paper.subjectConfig = {
      ...settings.subjectConfig,
      defaultBooks: style.bookPreferences.selectedBooks,
      suggestedChapters: undefined,
    };
  if (settings.blueprint && !settings.count)
    paper.minutes =
      settings.target === 20 ? 30 : settings.target === 40 ? 90 : 180;
  return settings.choice ? withChoices(paper, items, settings.mixed) : paper;
}
export async function withChoices(
  paper: Paper,
  items: Question[],
  mixed: boolean,
): Promise<Paper> {
  const saved = paper.questions;
  const alternatives: Record<number, Question> = {};
  const used = new Set(saved.map((q) => q.prompt));
  // Generate all alternatives together under the same tier and source policy.
  const style = paper.style;
  if (style && style.source !== "vault" && mixed) {
    const entries = saved
      .map((q, i) => ({ q, i }))
      .filter(({ q }) => [3, 5].includes(q.marks));
    if (!entries.length)
      throw Error("Internal choice requires 3- or 5-mark questions.");
    const slots = entries.map(({ q }) => ({
      grade: q.grade,
      subject: q.subject,
      chapter: q.chapter,
      marks: q.marks,
      difficulty: difficulty(style.difficultyTier),
    }));
    const response = await fetch("/api/generate-paper", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...style,
        subjectConfig: paper.subjectConfig,
        subject: slots[0].subject,
        classLevel: slots[0].grade,
        slots,
      }),
    });
    const generated = await response.json();
    if (!response.ok)
      throw Error(generated.error || "Could not create alternatives.");
    entries.forEach(({ i }, j) => {
      let other: Question = generated.questions[j];
      for (let retry = 0; used.has(other.prompt) && retry < 90; retry++) {
        other = localQuestion(
          {
            ...slots[j],
            difficultyTier: style.difficultyTier,
            pyqTag: other.pyqTag,
            bookSource: other.bookSource,
          },
          j + retry,
          71,
        );
      }
      if (used.has(other.prompt))
        throw Error("Could not find distinct alternatives.");
      used.add(other.prompt);
      alternatives[i] = other;
    });
    return { ...paper, alternatives };
  }
  if (style?.source === "vault") mixed = false;
  for (const [i, q] of saved.entries()) {
    if (![3, 5].includes(q.marks)) continue;
    let alt = items.find(
      (x) =>
        x.grade === q.grade &&
        x.subject === q.subject &&
        !x.options?.length &&
        x.chapter === q.chapter &&
        x.marks === q.marks &&
        !used.has(x.prompt),
    );
    if (!alt && mixed) {
      try {
        for (let j = 0; j < 90; j++) {
          const candidate = localQuestion(q, i + j + 13, 127);
          if (!used.has(candidate.prompt)) {
            alt = candidate;
            break;
          }
        }
      } catch {
        const response = await fetch("/api/generate-paper", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slots: [
              {
                grade: q.grade,
                subject: q.subject,
                chapter: q.chapter,
                marks: q.marks,
                difficulty: q.difficulty,
              },
            ],
          }),
        });
        if (response.ok) alt = (await response.json()).questions[0];
      }
    }
    if (!alt || used.has(alt.prompt))
      throw Error(
        "No matching alternative in " +
          q.chapter +
          ". Allow generation or turn off internal choice.",
      );
    used.add(alt.prompt);
    alternatives[i] = alt;
  }
  if (!Object.keys(alternatives).length)
    throw Error(
      "Internal choice requires 3- or 5-mark questions. Choose a longer test or turn it off.",
    );
  return { ...paper, alternatives };
}
export function revision(a: Attempt) {
  const missed = a.questions.filter((q, i) => a.scores[i] < q.marks);
  return revisionPaper(missed, a.title);
}
export function revisionPaper(missed: Question[], context: string) {
  if (!missed.length) throw Error("No missed questions.");
  const used = new Set(missed.map((q) => q.prompt));
  const prefixes = [
    "Try again.",
    "Show a different way to check your answer.",
    "Identify the key rule, then solve.",
    "Explain a possible mistake and correct it.",
    "Justify each step of your solution.",
  ];
  const questions = Array.from({ length: 5 }, (_, i) => {
    const q = missed[i % missed.length],
      round = Math.floor(i / missed.length);
    if (!round) return q;
    // Prefer new numbers for the same concept when a matching template exists.
    for (let variant = 0; variant < 6; variant++) {
      try {
        const generated = localQuestion(q, round * 4 + variant, 7);
        if (generated.concept === q.concept && !used.has(generated.prompt)) {
          used.add(generated.prompt);
          return {
            ...generated,
            topic: q.topic,
            misconception: q.misconception,
          };
        }
      } catch {
        break;
      }
    }
    // Retrieval practice keeps every follow-up on the exact failed concept.
    if (round === 1 && q.answer)
      return {
        ...q,
        prompt:
          "Solve independently and justify the principle used.\n" + q.prompt,
        questionType: "Short" as const,
        options: undefined,
        marks: 2,
        markingRubric: rubric(2),
      };
    if (round === 2 && q.misconception)
      return {
        ...q,
        prompt:
          "Which common mistake should you avoid here? Explain how to avoid it.\n" +
          q.prompt,
        answer: q.misconception,
        questionType: "Short" as const,
        options: undefined,
        marks: 2,
        markingRubric: rubric(2),
      };
    return {
      ...q,
      prompt: prefixes[round] + "\n" + q.prompt,
      options: undefined,
      questionType: "Short" as const,
    };
  });
  return makePaper(
    "Revision mini-test",
    questions,
    "Weak concepts · " + context,
  );
}
