import { activeSubjects, defaultSubjects } from "./subjects";
import { migrate } from "./backup";
import { seedData, referenceBank, demoMathItems } from "./seedData";
import type { Attempt, Question, Vault } from "./types";
import { makePaper, prepare } from "./paper";
import { localQuestion } from "./localPaper";

// Guest snapshots stay on this device. Authenticated writes use supabase/workspace.ts.
export interface VaultRepository {
  load(mode?: Workspace): Promise<Vault>;
  save(vault: Vault, mode?: Workspace): Promise<void>;
}
export type Workspace = "main" | "blank" | "demo";
const storageKey = (mode: Workspace) =>
  mode === "main" ? "papervault:v1" : "papervault:v1:" + mode;
export const activeWorkspace = "papervault:workspace";

// Use independent snapshots so edited or deleted vault questions are untouched.
export function withDemoHistory(vault: Vault, now = Date.now()): Vault {
  if (vault.attempts?.length) return vault;
  const samples = referenceBank(now).questions;
  const wrong: Record<string, string> = {
    "physics-0": "3 Ω",
    "physics-1": "12 / (6 + 3) = 1.33 A",
    "physics-2": "50 W",
    "physics-4": "12 cm, magnification 0.4",
    "chem-0": "Fe + O₂ → Fe₂O₃",
    "chem-2": "The pH 3 solution is twice as concentrated.",
    "chem-3": "Oxygen gas makes the batter expand.",
    "math-1": "k = 6",
    "math-2": "The width can be −15 m or 12 m.",
    "bio-2": "Half the tall plants are heterozygous.",
  };
  const attempts = ["physics", "chem", "math", "bio"].map(
    (batchId, index): Attempt => {
      const saved = samples.filter((q) => q.batchId === batchId).map(prepare);
      const questions: Question[] = [];
      const answers: Attempt["answers"] = {};
      const scores: number[] = [];
      // Five observations per chapter keep demo comparisons easy to explain.
      for (const chapter of new Set(saved.map((q) => q.chapter))) {
        const group = saved.filter((q) => q.chapter === chapter);
        for (let i = 0; i < 5; i++) {
          const q =
            group[i] ??
            localQuestion(
              {
                ...group[0],
                marks: 1,
                difficulty: i === 3 ? "Medium" : "Easy",
              },
              i,
              11 + index,
            );
          const miss =
            wrong[q.id] ??
            (chapter === "Heredity" && i === 1
              ? q.options?.find((o) => o !== q.answer)
              : undefined);
          answers[questions.length] = miss ?? q.answer;
          scores.push(miss ? 0 : q.marks);
          questions.push(q);
        }
      }
      if (batchId === "math") {
        // Keep the garden, rectangle and AP audit examples at positions 7–9.
        const [rectangle, series] = demoMathItems();
        const order = [0, 1, 3, 5, 6, 7, 2, 4, 8, 9];
        const previous = [...questions],
          responses = { ...answers },
          points = [...scores];
        order.forEach((old, i) => {
          questions[i] = previous[old];
          answers[i] = responses[old];
          scores[i] = points[old];
        });
        questions[7] = rectangle;
        answers[7] = "−13 cm";
        scores[7] = 0;
        questions[8] = series;
        answers[8] = "129. The reported sum is correct.";
        scores[8] = 0;
      }
      const paper = makePaper(
        "Class 10 · " + saved[0].subject,
        questions,
        "Demo student",
      );
      const visited = questions.map((_, i) => i);
      return {
        ...paper,
        questions,
        answers,
        scores,
        visited,
        demo: true,
        id: "demo-" + batchId,
        started: now - [19, 70, 143, 218][index] * 3600000,
        elapsed: Math.round(
          paper.minutes * 60 * [0.89, 0.77, 0.84, 0.72][index],
        ),
        current: visited.length - 1,
        flags: [],
        self: {},
      };
    },
  );
  return { ...vault, attempts };
}

export function serializeVault(vault: Vault) {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...vault,
      subjects: activeSubjects(vault),
    },
    null,
    2,
  );
}
export function exportVault(vault: Vault) {
  const json = serializeVault(vault);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  link.download =
    "papervault-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export const repository: VaultRepository = {
  async load(mode: Workspace = "main") {
    const raw = localStorage.getItem(storageKey(mode));
    if (raw === null) {
      const initial: Vault =
        mode === "blank"
          ? {
              curriculum: 2,
              subjects: defaultSubjects,
              questions: [],
              batches: [],
              attempts: [],
            }
          : mode === "demo"
            ? withDemoHistory(seedData())
            : seedData();
      await this.save(initial, mode);
      return initial;
    }
    const saved = migrate(JSON.parse(raw));
    if (
      mode === "demo" &&
      saved.active &&
      saved.active.started + saved.active.minutes * 60000 <= Date.now()
    )
      delete saved.active;
    return mode === "demo" ? withDemoHistory(saved) : saved;
  },
  async save(data, mode: Workspace = "main") {
    localStorage.setItem(
      storageKey(mode),
      JSON.stringify({ ...data, subjects: activeSubjects(data) }),
    );
  },
};
