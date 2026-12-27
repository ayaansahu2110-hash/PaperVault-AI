const test = require("node:test");
const assert = require("node:assert/strict");
const { POST } = require("../src/app/api/generate-paper/route.ts");
const { generationPrompt } = require("../src/lib/ai.ts");
const {
  defaults,
  tiers,
  books,
  availableBooks,
  paperTypes,
  assignments,
  tierLevels,
  difficulty,
  preferred,
} = require("../src/lib/paperStyle.ts");
const { pedagogy } = require("../src/lib/generationPrompt.ts");
const {
  assemble,
  plan,
  chaptersFor,
  total,
  start,
} = require("../src/lib/paper.ts");
const { seedData } = require("../src/lib/seedData.ts");
const { subjects } = require("../src/lib/types.ts");
const { tierQuestion } = require("../src/lib/tierQuestions.ts");
const { migrate } = require("../src/lib/backup.ts");
const { readCode, shareCode } = require("../src/lib/share.ts");
const katex = require("katex");
const slot = {
  grade: 10,
  subject: "Mathematics",
  chapter: "Quadratic Equations",
  marks: 3,
  difficulty: "Hard",
};
const config = {
  ...defaults,
  source: "ai",
  difficultyTier: "Challenge",
  pyqConfig: { mode: "strict", yearRange: 5, paperTypes: [...paperTypes] },
  bookPreferences: {
    selectedBooks: ["RD Sharma", "NCERT Exemplar"],
    customBook: "My exercise set",
    intensity: "heavy",
  },
};
const settings = {
  ...config,
  grade: 10,
  subject: "Mathematics",
  mix: "Challenge",
  count: false,
  target: 80,
  blueprint: true,
  chapters: chaptersFor(10, "Mathematics"),
  mixed: true,
  choice: true,
};
function call(body, headers = {}) {
  return POST(
    new Request("http://localhost/api/generate-paper", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
}
function offline(t) {
  for (const name of ["GEMINI_API_KEY", "OPENAI_API_KEY"]) {
    const old = process.env[name];
    delete process.env[name];
    t.after(() => {
      if (old !== undefined) process.env[name] = old;
    });
  }
}
test("strict generation request rejects mismatched, malformed and out-of-syllabus styles", async (t) => {
  offline(t);
  const base = { ...config, slots: [slot] };
  for (const patch of [
    { slots: [] },
    { difficultyTier: "Easy" },
    { difficultyTier: "Impossible" },
    { source: "vault" },
    { paperSize: 2 },
    { slots: [{ ...slot, marks: 5, assertion: true }] },
    { pyqConfig: { ...config.pyqConfig, paperTypes: [] } },
    { pyqConfig: { ...config.pyqConfig, yearRange: 4 } },
    ...[
      [...config.bookPreferences.selectedBooks, "RS Aggarwal"],
      ["HC Verma (Concepts of Physics)"],
      ["Cengage / JEE Foundation"],
      ["RD Sharma", "RD Sharma"],
    ].map((selectedBooks) => ({
      bookPreferences: { ...config.bookPreferences, selectedBooks },
    })),
  ]) {
    assert.equal(
      (await call({ ...base, ...patch })).status,
      400,
      JSON.stringify(patch),
    );
  }
  assert.equal((await call(base)).status, 200);
});
test("AI prompt isolates custom input, encodes each book's teaching method and enforces depth", async (t) => {
  for (const name of Object.values(books).flat())
    assert.ok(pedagogy[name]?.length > 36, name);
  const prompt = generationPrompt(config);
  for (const pattern of [
    /FORBID single-step/,
    /3 distinct reasoning/,
    /misconceptionHint/,
    /KaTeX/,
    /50% competency/,
    /Never claim verbatim/,
    /RD Sharma/,
    /parameter/,
    /NCERT Exemplar/,
    /Olympiad/,
  ])
    assert.match(prompt, pattern);
  assert.doesNotMatch(prompt, /My exercise set/);
  assert.match(
    generationPrompt({ ...defaults, difficultyTier: "Hard" }),
    /Combine at least two concepts/,
  );
  assert.doesNotMatch(generationPrompt(defaults), /Olympiad/);
  const outbound = t.mock.method(globalThis, "fetch", async () => {
    throw Error("Unexpected network call");
  });
  const data = await (
    await call(
      { ...config, slots: [slot] },
      { "x-ai-provider": "Gemini", "x-ai-key": crypto.randomUUID() },
    )
  ).json();
  assert.equal(data.mode, "local practice questions");
  assert.equal(outbound.mock.callCount(), 0);
  assert.match(data.questions[0].pyqTag, /Pattern/);
});
test("pure AI, smart mix, internal choices and shared snapshots keep source proportions", async (t) => {
  offline(t);
  const saved = seedData(0).questions;
  t.mock.method(globalThis, "fetch", async (_, options) =>
    call(JSON.parse(options.body)),
  );
  for (const source of ["mixed", "ai"]) {
    const s = {
      ...settings,
      source,
      pyqConfig: {
        ...config.pyqConfig,
        mode: source === "mixed" ? "mix" : "strict",
      },
    };
    const paper = await assemble(s, saved);
    assert.equal(total(paper.questions), 80);
    assert.equal(paper.questions.length, 38);
    assert.equal(
      paper.questions.filter((q) => q.pyqTag).length,
      source === "mixed" ? 19 : 38,
    );
    assert.equal(paper.questions.filter((q) => q.bookSource).length, 29);
    if (source === "ai")
      assert.ok(paper.questions.every((q) => q.source === "ai-generated"));
    assert.ok(
      paper.questions.every(
        (q) => q.difficulty === "Hard" && q.difficultyTier === "Challenge",
      ),
    );
    assert.equal(Object.keys(paper.alternatives).length, 10);
    for (const [i, q] of Object.entries(paper.alternatives)) {
      assert.notEqual(q.prompt, paper.questions[i].prompt);
      assert.equal(q.difficultyTier, "Challenge");
      if (source === "ai") assert.match(q.pyqTag, /Pattern|Style/);
    }
    const url = new URL(shareCode(paper), "https://example.test");
    const restored = readCode(
      url.searchParams.get("shared") + url.hash.slice(1),
    );
    assert.deepEqual(
      JSON.parse(JSON.stringify(restored)),
      JSON.parse(JSON.stringify(paper)),
    );
    assert.deepEqual(
      migrate({ ...seedData(), active: start(paper) }).active.style,
      paper.style,
    );
  }
  const vault = plan(
    { ...settings, source: "vault", count: true, target: 3 },
    saved,
  );
  assert.equal(vault.slots.length, 0);
  assert.equal(vault.saved.length, 3);
});
test("class and subject restrictions, favorite matching and rounded PYQ allocations", () => {
  assert.ok(
    availableBooks("Physics", 11).includes("HC Verma (Concepts of Physics)"),
  );
  assert.ok(
    !availableBooks("Physics", 10).includes("HC Verma (Concepts of Physics)"),
  );
  assert.ok(!availableBooks("Chemistry", 8).some((t) => t.includes("Tandon")));
  assert.deepEqual(
    preferred(["RD Sharma", "HC Verma", "Allen Module"], "Mathematics", 10)
      .selectedBooks,
    ["RD Sharma"],
  );
  assert.equal(
    preferred(["RD Sharma", "Allen Module"], "Mathematics", 10).customBook,
    "Allen Module",
  );
  const tags = assignments(
    {
      ...config,
      pyqConfig: { mode: "mix", yearRange: 3, paperTypes: [paperTypes[0]] },
    },
    9,
  );
  assert.equal(tags.filter((t) => t.pyqTag).length, 5);
  assert.ok(
    tags.every((t) => !t.pyqTag || /202[456] PYQ Pattern/.test(t.pyqTag)),
  );
  assert.equal(tags.filter((t) => t.bookSource).length, 7);
});
test("offline tier matrix uses supported Bloom levels, distinct traps, cases and valid KaTeX", () => {
  function checkMath(q) {
    for (const line of [
      q.prompt,
      q.answer,
      q.explanation,
      q.casePassage,
      ...q.socraticHints,
      ...q.markingRubric,
      q.assertionReason?.reason,
    ]) {
      if (!line) continue;
      assert.equal(line.split("$").length % 2, 1, line);
      for (const match of line.matchAll(/\$([^$]+)\$/g))
        katex.renderToString(match[1], { throwOnError: true, strict: "error" });
    }
  }
  seedData()
    .questions.filter((q) => q.id.startsWith("rigor-"))
    .forEach(checkMath);
  for (const subject of subjects)
    for (const grade of [8, 9, 10, 11, 12])
      for (const chapter of chaptersFor(grade, subject))
        for (const tier of tiers) {
          for (const i of [0, 1, 2, 3, 4, 5]) {
            const q = tierQuestion(
              {
                grade,
                subject,
                chapter,
                difficulty: difficulty(tier),
                marks: i || 1,
                assertion: i === 0,
              },
              i,
              1,
              tier,
            );
            assert.ok(tierLevels[tier].includes(q.bloomLevel));
            checkMath(q);
            if (q.options) {
              assert.equal(new Set(q.options).size, 4);
              assert.ok(q.options.includes(q.answer));
              if (!q.assertionReason)
                for (const v of q.options)
                  if (v !== q.answer) assert.ok(q.misconception.includes(v));
            }
            if (i === 4) {
              assert.ok(q.casePassage);
              assert.match(q.prompt, /\(c\)/);
            }
          }
        }
});

test("SQP competency allocation is weighted by marks and prioritizes the case studies", () => {
  const marks = [
    ...Array(20).fill(1),
    ...Array(5).fill(2),
    ...Array(6).fill(3),
    ...Array(4).fill(5),
    ...Array(3).fill(4),
  ];
  const assigned = assignments(config, marks.length, marks.length, marks);
  assert.equal(
    marks.reduce((sum, m, i) => sum + (assigned[i].competency ? m : 0), 0),
    40,
  );
  assert.ok(assigned.slice(-3).every((a) => a.competency));
});
test("offline MCQs keep four distinct choices as parameters and problem families rotate", () => {
  for (const tier of tiers)
    for (const grade of [8, 9, 10, 11, 12])
      for (const subject of subjects)
        for (const chapter of chaptersFor(grade, subject)) {
          const concepts = new Set();
          for (let i = 0; i < 400; i++) {
            const q = tierQuestion(
              {
                chapter,
                grade,
                subject,
                difficulty: difficulty(tier),
                marks: 1,
              },
              i,
              17,
              tier,
            );
            assert.equal(new Set(q.options).size, 4);
            concepts.add(q.concept);
          }
          if (grade === 10 && subject === "Mathematics" && tier === "Challenge")
            assert.ok(concepts.size >= 3);
        }
});
