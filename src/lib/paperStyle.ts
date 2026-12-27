import {
  catalog,
  coreBooks,
  lookup,
  fallbackBooks,
  type SubjectConfig,
} from "./subjects";
import { z } from "zod";
import type { Bloom, Difficulty, Grade, Subject } from "./types";
export const tiers = ["Easy", "Medium", "Hard", "Challenge"] as const;
export type Tier = (typeof tiers)[number];
export const tierNames: Record<Tier, string> = {
  Easy: "Foundation (Easy)",
  Medium: "Board Standard (Medium)",
  Hard: "HOTS / Hard",
  Challenge: "Olympiad / Topper Challenge",
};
export const tierLevels: Record<Tier, Bloom[]> = {
  Easy: ["Remember", "Understand"],
  Medium: ["Understand", "Apply"],
  Hard: ["Apply", "Analyze"],
  Challenge: ["Analyze", "Evaluate"],
};
export const difficulty = (tier: Tier): Difficulty =>
  tier === "Challenge" ? "Hard" : tier;
export const paperTypes = [
  "Board Main Papers",
  "CBSE / ICSE Official Sample Papers (SQP)",
  "Compartment / Practice Papers",
] as const;
export const sources = {
  vault: "My Saved Vault Only",
  mixed: "Vault + Smart Mix",
  ai: "Board Paper Generator",
};
export const books = coreBooks;
export function availableBooks(
  subject: Subject,
  grade: Grade,
  config?: SubjectConfig,
): string[] {
  const choices =
    (config?.name === subject ? config.defaultBooks : undefined) ??
    lookup(subject)?.defaultBooks ??
    fallbackBooks;
  return choices.filter((b) =>
    b.includes("Manjit")
      ? grade === 9 || grade === 10
      : /Cengage|HC Verma|OP Tandon/.test(b)
        ? grade >= 11
        : true,
  );
}
const distinct = (items: string[]) =>
  new Set(items.map((b) => b.toLowerCase())).size === items.length;
const book = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine(
    (s) => !/[<>]/.test(s) && Array.from(s).every((c) => c.charCodeAt(0) >= 32),
  );
export const styleShape = {
  difficultyTier: z.enum(tiers),
  source: z.enum(["vault", "mixed", "ai"]),
  board: z.enum(["CBSE", "ICSE", "State Board"]),
  pyqConfig: z.strictObject({
    mode: z.enum(["off", "mix", "strict"]),
    yearRange: z.literal([3, 5, 10]),
    paperTypes: z.array(z.enum(paperTypes)).min(1).max(3).refine(distinct),
  }),
  bookPreferences: z
    .strictObject({
      selectedBooks: z.array(book).max(2).refine(distinct),
      customBook: z.union([z.literal(""), book]),
      intensity: z.enum(["light", "heavy"]),
    })
    .refine(
      (p) => !p.customBook || distinct([...p.selectedBooks, p.customBook]),
    ),
};
export const styleSchema = z.strictObject(styleShape);
export type PaperStyle = z.infer<typeof styleSchema>;
export type Preferences = PaperStyle["bookPreferences"];
export const defaults: PaperStyle = {
  source: "mixed",
  difficultyTier: "Medium",
  board: "CBSE",
  pyqConfig: {
    mode: "off",
    yearRange: 3,
    paperTypes: [paperTypes[0], paperTypes[1]],
  },
  bookPreferences: { selectedBooks: [], customBook: "", intensity: "light" },
};
export const names = (p: Preferences) =>
  [...p.selectedBooks, p.customBook].filter(Boolean);
export function preferred(
  favorites: string[],
  subject: Subject,
  grade: Grade,
  config?: SubjectConfig,
  knownCustom: string[] = [],
): Preferences {
  const choices = availableBooks(subject, grade, config);
  const known: string[] = [
    ...catalog.flatMap((c) => c.defaultBooks),
    ...knownCustom,
    ...choices,
  ];
  const selectedBooks = favorites
    .map((f) =>
      choices.find(
        (b) => b.toLowerCase() === f.toLowerCase() || b.startsWith(f + " ("),
      ),
    )
    .filter((b): b is string => !!b);
  const customBook =
    favorites.find(
      (f) =>
        !known.some(
          (b) => b.toLowerCase() === f.toLowerCase() || b.startsWith(f + " ("),
        ) && book.safeParse(f).success,
    ) ?? "";
  return {
    selectedBooks: [...new Set(selectedBooks)].slice(0, 2),
    customBook,
    intensity: "light",
  };
}
export function quotas(size: number, style: PaperStyle) {
  const { mode } = style.pyqConfig,
    p = style.bookPreferences;
  return {
    pyq: mode === "strict" ? size : mode === "mix" ? Math.ceil(size / 2) : 0,
    aligned: names(p).length
      ? Math.ceil(size * (p.intensity === "heavy" ? 0.75 : 0.3))
      : 0,
  };
}
export function styleSummary(s: PaperStyle) {
  const { mode, yearRange } = s.pyqConfig,
    titles = names(s.bookPreferences);
  return [
    tierNames[s.difficultyTier],
    sources[s.source],
    s.source !== "vault" &&
      mode !== "off" &&
      (mode === "mix" ? "50% PYQ" : "PYQ focus") +
        " · " +
        (2027 - yearRange) +
        "–2026",
    s.source !== "vault" &&
      titles.length > 0 &&
      titles.join(" + ") + " · " + s.bookPreferences.intensity,
  ]
    .filter(Boolean)
    .join(" · ");
}
export type Assignment = {
  pyqTag?: string;
  bookSource?: string;
  competency?: boolean;
};
// Subset sum by marks, prioritising case passages before shorter applications.
// Odd totals round up when feasible, otherwise choose the nearest attainable weight.
function competencySlots(marks: number[]) {
  const total = marks.reduce((sum, value) => sum + value, 0);
  const ways = new Map<number, number[]>([[0, []]]);
  const ordered = marks
    .map((value, index) => ({ value, index }))
    .sort(
      (a, b) =>
        Number(b.value === 4) - Number(a.value === 4) ||
        (a.index % 2) - (b.index % 2),
    );
  for (const { value, index } of ordered) {
    for (const [sum, indices] of [...ways]) {
      if (!ways.has(sum + value)) ways.set(sum + value, [...indices, index]);
    }
  }
  const [best] = [...ways.keys()].sort(
    (a, b) => Math.abs(2 * a - total) - Math.abs(2 * b - total) || b - a,
  );
  return new Set(ways.get(best));
}
export function assignments(
  style: PaperStyle,
  count: number,
  size = count,
  marks: number[] = Array(count).fill(1),
): Assignment[] {
  const competency = competencySlots(marks);
  const { pyq, aligned } = quotas(size, style),
    titles = names(style.bookPreferences);
  const { yearRange, paperTypes: types } = style.pyqConfig;
  let yearIndex = 0,
    bookIndex = 0;
  const due = (i: number, n: number) =>
    Math.ceil(((i + 1) * n) / count) > Math.ceil((i * n) / count);
  return Array.from({ length: count }, (_, i) => {
    const row: Assignment = { competency: competency.has(i) };
    if (due(i, pyq)) {
      const year = 2026 - (yearIndex % yearRange),
        kind = types[yearIndex++ % types.length];
      row.pyqTag =
        style.board +
        " " +
        (kind === paperTypes[0]
          ? year + " PYQ Pattern"
          : kind === paperTypes[1]
            ? "SQP " +
              (year === 2027 - yearRange
                ? year
                : year - 1 + "–" + String(year).slice(-2)) +
              " Style"
            : year + " Practice Pattern");
    }
    if (due(i, aligned))
      row.bookSource = titles[bookIndex++ % titles.length] + " Style";
    return row;
  });
}
