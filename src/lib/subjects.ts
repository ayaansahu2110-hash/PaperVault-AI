import { z } from "zod";
import type { CSSProperties } from "react";
import type { Vault, Question, Paper } from "./types";

export const swatches = {
  Indigo: "#6366F1",
  Emerald: "#10B981",
  Amber: "#F59E0B",
  Rose: "#F43F5E",
  Violet: "#8B5CF6",
  Cyan: "#06B6D4",
  Teal: "#14B8A6",
  Orange: "#F97316",
};
export const subjectKey = (name: string) =>
  name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const label = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine(
    (s) => !/[<>]/.test(s) && Array.from(s).every((c) => c.charCodeAt(0) >= 32),
  );
export const subjectName = label.refine(
  (s) => !["__proto__", "constructor", "prototype"].includes(subjectKey(s)),
);
const unique = (values: string[]) =>
  new Set(values.map(subjectKey)).size === values.length;
export const subjectSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]{1,90}$/),
  name: subjectName,
  category: z.enum([
    "STEM",
    "Languages",
    "Social & Humanities",
    "Commerce",
    "Custom",
  ]),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  shortCode: z.string().min(1).max(8),
  isCustom: z.boolean().optional(),
  defaultBooks: z.array(label).max(20).refine(unique),
  suggestedChapters: z
    .array(z.string().trim().min(1).max(160))
    .max(50)
    .refine(unique)
    .optional(),
});
export type SubjectConfig = z.infer<typeof subjectSchema>;
const { Indigo, Emerald, Amber, Rose, Violet, Cyan, Teal, Orange } = swatches;
const language = [
  "Oswaal Question Bank",
  "All in One (Arihant)",
  "Golden Guide",
  "CBSE Official SQP",
];
const humanities = [
  "NCERT Textbooks",
  "All in One (Arihant)",
  "Oswaal / Educart Competency Bank",
  "Xam Idea",
];
export const fallbackBooks = ["School Textbook / Notes"];
export const coreBooks: Record<string, string[]> = {
  Mathematics: [
    "NCERT Textbook",
    "NCERT Exemplar",
    "RD Sharma",
    "RS Aggarwal",
    "Oswaal / Educart Question Bank",
    "ML Aggarwal (ICSE)",
    "Cengage / JEE Foundation",
  ],
  Physics: [
    "NCERT + Exemplar",
    "Lakhmir Singh & Manjit Kaur",
    "S. Chand / Pradeep's",
    "HC Verma (Concepts of Physics)",
    "SL Arora",
    "All in One / Oswaal",
  ],
  Chemistry: [
    "NCERT + Exemplar",
    "Lakhmir Singh",
    "Pradeep's New Course",
    "OP Tandon / MS Chouhan",
    "Oswaal Competency Bank",
  ],
  Biology: [
    "NCERT Line-by-Line",
    "NCERT Exemplar",
    "Trueman's Elementary Biology",
    "MTG NCERT at Your Fingertips",
    "Lakhmir Singh",
  ],
};
const preset = (
  name: string,
  category: SubjectConfig["category"],
  color: string,
  shortCode: string,
  chapters: string[],
  defaultBooks = humanities,
): SubjectConfig => ({
  id: shortCode.toLowerCase(),
  name,
  category,
  color,
  shortCode,
  suggestedChapters: chapters,
  defaultBooks,
});
const lang = (
  name: string,
  code: string,
  color: string,
  books: string,
  chapters: string[],
) =>
  preset(name, "Languages", color, code, chapters, [
    "NCERT Textbooks" + (books ? " (" + books + ")" : ""),
    ...language,
  ]);
export const catalog: SubjectConfig[] = [
  preset("Mathematics", "STEM", "#7461EF", "MA", [], coreBooks.Mathematics),
  preset("Physics", "STEM", "#3587F6", "PH", [], coreBooks.Physics),
  preset("Chemistry", "STEM", Amber, "CH", [], coreBooks.Chemistry),
  preset("Biology", "STEM", Emerald, "BI", [], coreBooks.Biology),
  lang("English", "EN", Orange, "First Flight / Footprints", [
    "Reading Comprehension",
    "Grammar",
    "Formal Writing",
    "Literature",
  ]),
  lang("Hindi", "HI", Rose, "Sparsh / Sanchayan", [
    "Course A · क्षितिज",
    "Course A · कृतिका",
    "Course B · स्पर्श",
    "Course B · संचयन",
    "व्याकरण",
    "लेखन",
  ]),
  preset("Social Science", "Social & Humanities", Teal, "SST", [
    "Nationalism in India",
    "Resources and Development",
    "Power Sharing",
    "Development",
  ]),
  lang("Sanskrit", "SA", Amber, "Shemushi", [
    "अपठित अवबोधनम्",
    "व्याकरणम्",
    "शेमुषी",
  ]),
  lang("French", "FR", Violet, "", [
    "Compréhension",
    "Les Adjectifs",
    "Production écrite",
  ]),
  lang("German", "DE", Teal, "", ["Lesen", "Grammatik", "Schreiben"]),
  preset(
    "Computer Science / IT",
    "STEM",
    Cyan,
    "CS",
    ["Programming", "Databases", "Networks"],
    ["NCERT Computer Science", "Sumita Arora", "CBSE Official SQP"],
  ),
  preset(
    "Artificial Intelligence",
    "STEM",
    Indigo,
    "AI",
    ["AI Project Cycle", "Data Literacy", "AI Ethics"],
    ["CBSE AI Handbook", "CBSE Official SQP"],
  ),
  preset("History", "Social & Humanities", Orange, "HIS", [
    "Nationalism in India",
    "Print Culture",
    "The Industrial Age",
  ]),
  preset("Geography", "Social & Humanities", Emerald, "GEO", [
    "Resources and Development",
    "Agriculture",
    "Water Resources",
  ]),
  preset("Political Science", "Social & Humanities", Violet, "POL", [
    "Federalism",
    "Power Sharing",
    "Political Parties",
  ]),
  preset("Psychology", "Social & Humanities", Rose, "PSY", [
    "Learning",
    "Memory",
    "Motivation",
  ]),
  preset("Sociology", "Social & Humanities", Teal, "SOC", [
    "Social Institutions",
    "Culture",
    "Social Change",
  ]),
  preset(
    "Accountancy",
    "Commerce",
    Emerald,
    "ACC",
    [
      "Journal Entries",
      "Ledger",
      "Trial Balance",
      "Partnership Fundamentals",
      "Financial Ratios",
    ],
    ["TS Grewal", "DK Goel", "NCERT Accountancy", "Oswaal SQP"],
  ),
  preset(
    "Business Studies",
    "Commerce",
    Orange,
    "BST",
    ["Principles of Management", "Planning", "Marketing"],
    [
      "NCERT Business Studies",
      "Poonam Gandhi",
      "Subhash Dey",
      "Oswaal Case-Study Bank",
    ],
  ),
  preset(
    "Economics",
    "Commerce",
    Indigo,
    "ECO",
    ["Demand", "Supply", "National Income"],
    ["Sandeep Garg", "TR Jain & VK Ohri", "NCERT Economics", "VK Global"],
  ),
  preset(
    "Applied Mathematics",
    "Commerce",
    Cyan,
    "AM",
    ["Financial Mathematics", "Statistics", "Probability"],
    coreBooks.Mathematics,
  ),
  preset(
    "Entrepreneurship",
    "Commerce",
    Amber,
    "ENT",
    ["Business Planning", "Market Analysis", "Enterprise Growth"],
    ["NCERT Entrepreneurship", "CBSE Official SQP"],
  ),
];
export const defaultSubjects = catalog.slice(0, 7);
export const activeSubjects = (v: Pick<Vault, "subjects">) =>
  v.subjects?.length ? v.subjects : defaultSubjects;
export const lookup = (name: string, list: SubjectConfig[] = catalog) =>
  list.find((c) => subjectKey(c.name) === subjectKey(name));
const reserved = (name: string) =>
  ["general", "unclassified"].includes(subjectKey(name));
const general = preset(
  "General",
  "Custom",
  Teal,
  "GEN",
  ["General"],
  fallbackBooks,
);
export const subjectList = z
  .array(subjectSchema)
  .refine(
    (rows) =>
      unique(rows.map((c) => c.name)) &&
      unique(rows.map((c) => c.id)) &&
      rows.every((c) =>
        c.isCustom
          ? c.category === "Custom" &&
            !reserved(c.name) &&
            !lookup(c.name) &&
            !catalog.some((p) => p.id === c.id) &&
            c.id !== general.id
          : [...catalog, general].some(
              (p) => p.id === c.id && p.name === c.name,
            ),
      ),
  );
export function createSubject(
  list: SubjectConfig[],
  name: string,
  color: string = Indigo,
  defaultBooks: string[] = [],
  suggestedChapters: string[] = [],
): SubjectConfig {
  name = name.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (!subjectName.safeParse(name).success || reserved(name))
    throw Error("Choose a valid subject name of up to 80 characters.");
  if (lookup(name, list) || lookup(name))
    throw Error(
      "This subject already exists. Select it in the school library.",
    );
  const shortCode = Array.from(name)
    .slice(0, 2)
    .join("")
    .toUpperCase()
    .slice(0, 8);
  const parsed = subjectSchema.safeParse({
    id: crypto.randomUUID(),
    name,
    shortCode,
    color,
    category: "Custom",
    isCustom: true,
    defaultBooks: defaultBooks.length ? defaultBooks : fallbackBooks,
    suggestedChapters,
  });
  if (!parsed.success)
    throw Error(
      "Use distinct titles, up to 20 books and 50 chapters. Keep books under 81 characters and chapters under 161.",
    );
  return parsed.data;
}

/** Preserve the canonical ID and language rules when customizing a hidden preset. */
export function configureSubject(
  list: SubjectConfig[],
  name: string,
  color: string,
  books: string[],
  chapters: string[],
): SubjectConfig {
  const preset = lookup(name);
  if (!preset || lookup(name, list))
    return createSubject(list, name, color, books, chapters);
  const row = subjectSchema.safeParse({
    ...preset,
    color,
    defaultBooks: books.length ? books : preset.defaultBooks,
    suggestedChapters: chapters.length ? chapters : preset.suggestedChapters,
  });
  if (!row.success)
    throw Error("Check for duplicate or overly long books and chapters.");
  return row.data;
}
export function includeSubjects(list: SubjectConfig[], names: string[]) {
  const next = [...list];
  for (const name of names) {
    if (lookup(name, next) || subjectKey(name) === "unclassified") continue;
    next.push(
      lookup(name) ?? (reserved(name) ? general : createSubject(next, name)),
    );
  }
  return next;
}
// Hidden presets stay accessible in the vault while they contain questions.
export const folderNames = (v: Vault) =>
  Array.from(
    new Set([
      ...activeSubjects(v).map((s) => s.name),
      ...v.questions.map((q) => q.subject),
    ]),
  );
export function changeSubject(v: Vault, id: string, newName?: string): Vault {
  const list = activeSubjects(v),
    old = list.find((c) => c.id === id && c.isCustom);
  if (!old) throw Error("Choose a custom subject.");
  const others = list.filter((s) => s.id !== id);
  const target =
    newName === undefined
      ? general
      : {
          ...createSubject(
            others,
            newName,
            old.color,
            old.defaultBooks,
            old.suggestedChapters,
          ),
          id,
        };
  const replace = (q: Question) =>
    q.subject === old.name ? { ...q, subject: target.name } : q;
  function remap<T extends Paper>(p: T): T {
    if (
      ![...p.questions, ...Object.values(p.alternatives ?? {})].some(
        (q) => q.subject === old!.name,
      )
    )
      return p;
    return {
      ...p,
      subjectConfig:
        p.subjectConfig?.name === old!.name ? target : p.subjectConfig,
      title: p.title.replaceAll(old!.name, () => target.name),
      questions: p.questions.map(replace),
      alternatives:
        p.alternatives &&
        Object.fromEntries(
          Object.entries(p.alternatives).map(([i, q]) => [i, replace(q)]),
        ),
    };
  }
  const used =
    v.questions.some((q) => q.subject === old.name) ||
    [...(v.attempts ?? []), ...(v.active ? [v.active] : [])].some((p) =>
      p.questions.some((q) => q.subject === old.name),
    );
  return {
    ...v,
    subjects:
      newName === undefined
        ? used || !others.length
          ? includeSubjects(others, ["General"])
          : others
        : list.map((c) => (c.id === id ? target : c)),
    questions: v.questions.map(replace),
    active: v.active && remap(v.active),
    attempts: v.attempts?.map(remap),
  };
}
export function subjectStyle(
  name: string,
  list: SubjectConfig[] = catalog,
): CSSProperties {
  const color = (lookup(name, list) ?? lookup(name))?.color ?? Teal;
  return { "--subject-color": color, "--tone": color } as CSSProperties;
}
