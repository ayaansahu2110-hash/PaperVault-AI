const test = require("node:test");
const assert = require("node:assert/strict");
const {
  catalog,
  createSubject,
  configureSubject,
  defaultSubjects,
  changeSubject,
  subjectList,
  includeSubjects,
  swatches,
} = require("../src/lib/subjects.ts");
const { addBatch, toQuestion } = require("../src/lib/questions.ts");
const { migrate, mergeVault } = require("../src/lib/backup.ts");
const { serializeVault } = require("../src/lib/storage.ts");
const { parseLocal, generationPrompt } = require("../src/lib/ai.ts");
const { assemble, start, chaptersFor, total } = require("../src/lib/paper.ts");
const { defaults, availableBooks } = require("../src/lib/paperStyle.ts");
const { POST } = require("../src/app/api/generate-paper/route.ts");
const { shareCode, readCode } = require("../src/lib/share.ts");
test("personalized French keeps the language preset and survives a backup", () => {
  const row = configureSubject(
    defaultSubjects,
    " french ",
    swatches.Teal,
    ["Bonjour"],
    [],
  );
  const list = [...defaultSubjects, row];
  assert.equal(row.name, "French");
  assert.equal(row.category, "Languages");
  assert.deepEqual(availableBooks(row.name, 10, row), ["Bonjour"]);
  assert.ok(subjectList.safeParse(list).success);
  assert.throws(() => configureSubject(list, "French", swatches.Teal, [], []));
  const restored = migrate({
    questions: [],
    attempts: [],
    batches: [],
    subjects: list,
    curriculum: 2,
  });
  assert.deepEqual(restored.subjects.at(-1), row);
});
const robotics = createSubject(
  defaultSubjects,
  "Robotics",
  swatches.Cyan,
  ["Build Lab"],
  ["Sensors"],
);
const batch = {
  id: "b",
  kind: "text",
  name: "Worksheet",
  createdAt: new Date().toISOString(),
};
const base = {
  questions: [],
  batches: [],
  curriculum: 2,
  subjects: [...defaultSubjects, robotics],
};
const q = toQuestion(
  parseLocal("Robotics: Explain the feedback loop.", ["Robotics"])[0],
  "b",
  0,
);
test("catalog and custom subjects validate names, preserve preferences, rename and safely remove", () => {
  assert.equal(catalog.length, 22);
  assert.deepEqual(
    parseLocal(
      "Class 9 Maths worksheet\n1. Define photosynthesis.\n2. Explain electrolysis.",
    ).map((q) => q.subject),
    ["Biology", "Chemistry"],
  );
  assert.equal(
    parseLocal("Explain the structure of the heart.", ["Art"])[0].subject ===
      "Art",
    false,
  );
  assert.equal(defaultSubjects.length, 7);
  assert.ok(subjectList.safeParse([...catalog, robotics]).success);
  for (const name of [
    " robotics ",
    "ROBOTICS",
    "french",
    "General",
    "constructor",
    "  ",
  ])
    assert.throws(() => createSubject(base.subjects, name));
  assert.deepEqual(availableBooks("Robotics", 10, robotics), ["Build Lab"]);
  assert.ok(availableBooks("Accountancy", 12).includes("TS Grewal"));
  const data = addBatch(base, batch, [q]);
  const active = start({
    questions: [q],
    title: "Robotics",
    subjectConfig: robotics,
    origin: "Vault",
    minutes: 4,
  });
  const renamed = changeSubject(
    { ...data, active },
    robotics.id,
    "Robotics & Coding",
  );
  assert.equal(renamed.questions[0].subject, "Robotics & Coding");
  assert.equal(renamed.active.questions[0].subject, "Robotics & Coding");
  assert.equal(renamed.active.subjectConfig.name, "Robotics & Coding");
  assert.throws(() => changeSubject(renamed, robotics.id, "hindi"));
  const removed = changeSubject(renamed, robotics.id);
  assert.equal(removed.questions[0].subject, "General");
  assert.equal(removed.active.questions[0].subject, "General");
  assert.equal(
    removed.subjects.some((c) => c.id === robotics.id),
    false,
  );
  assert.equal(removed.questions[0].id, q.id);
  assert.equal(data.questions[0].subject, "Robotics");
});
test("export, legacy import, merge and invalid subject payloads", () => {
  const backup = JSON.parse(serializeVault(addBatch(base, batch, [q])));
  const parsed = migrate(backup, true);
  assert.deepEqual(parsed.subjects, base.subjects);
  assert.deepEqual(mergeVault(parsed, parsed).subjects, base.subjects);
  assert.throws(() =>
    migrate(
      { ...backup, subjects: [{ ...robotics, color: "var(--bad)" }] },
      true,
    ),
  );
  delete backup.subjects;
  assert.ok(migrate(backup, true).subjects.some((c) => c.name === "Robotics"));
  assert.deepEqual(
    migrate({ ...backup, questions: [] }, true).subjects,
    defaultSubjects,
  );
});
test("non-STEM classification preserves Unicode and creates newly detected folders", () => {
  const lines = [
    "Change this sentence to passive voice.",
    "समास की परिभाषा लिखिए।",
    "What is federalism?",
    "Record a journal entry for cash received.",
    "Define elasticity of demand.",
    "Explain Fayol's principle of unity of command.",
    "Conjuguez le verbe être au passé composé.",
    "बालकः किं पठति?",
  ];
  const items = parseLocal(lines.map((x, i) => i + 1 + ". " + x).join("\n"));
  assert.deepEqual(
    items.map((q) => q.subject),
    [
      "English",
      "Hindi",
      "Social Science",
      "Accountancy",
      "Economics",
      "Business Studies",
      "French",
      "Sanskrit",
    ],
  );
  assert.deepEqual(
    items.map((q) => q.questionText),
    lines,
  );
  const saved = addBatch(
    { questions: [], batches: [] },
    batch,
    items.map((q, i) => toQuestion(q, batch.id, i)),
  );
  assert.equal(saved.subjects.filter((c) => c.name === "French").length, 1);
  assert.equal(
    parseLocal("Class 10 Robotics\n1. What is torque?", ["Robotics"])[0]
      .subject,
    "Robotics",
  );
  assert.equal(
    parseLocal("Subject: Design Thinking\n1. Explain ideation.")[0].subject,
    "Design Thinking",
  );
  assert.equal(
    includeSubjects(defaultSubjects, ["french", "French"]).length,
    8,
  );
});
test("empty custom subject builds an 80-mark test, choices and an exact share link without a provider", async (t) => {
  for (const name of ["GEMINI_API_KEY", "OPENAI_API_KEY"]) {
    const old = process.env[name];
    delete process.env[name];
    t.after(() => {
      if (old !== undefined) process.env[name] = old;
    });
  }
  t.mock.method(globalThis, "fetch", async (_, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.subject, "Robotics");
    assert.equal(body.classLevel, 10);
    return POST(
      new Request("http://localhost/api/generate-paper", {
        method: "POST",
        body: options.body,
      }),
    );
  });
  const settings = {
    ...defaults,
    grade: 10,
    subject: "Robotics",
    subjectConfig: robotics,
    chapters: chaptersFor(10, "Robotics", robotics),
    target: 80,
    source: "ai",
    mix: "Challenge",
    mixed: true,
    count: false,
    choice: true,
    blueprint: true,
    bookPreferences: {
      selectedBooks: ["Build Lab"],
      intensity: "heavy",
      customBook: "",
    },
  };
  const paper = await assemble(settings, []);
  assert.equal(total(paper.questions), 80);
  assert.equal(Object.keys(paper.alternatives).length, 10);
  assert.ok(
    paper.questions.every(
      (q) => q.subject === "Robotics" && q.chapter === "Sensors" && q.answer,
    ),
  );
  const link = new URL(shareCode(paper), "http://localhost");
  const restored = readCode(
    link.searchParams.get("shared") + link.hash.slice(1),
  );
  assert.equal(restored.subjectConfig.color, robotics.color);
  assert.deepEqual(
    restored.questions.map((q) => q.id),
    paper.questions.map((q) => q.id),
  );
});
test("server prompts select the right domain without interpolating custom names", () => {
  assert.match(generationPrompt(defaults, "Hindi"), /Devanagari/);
  assert.match(generationPrompt(defaults, "Accountancy"), /ledger/);
  assert.match(generationPrompt(defaults, "Geography"), /chronology/);
  assert.doesNotMatch(generationPrompt(defaults, "My syllabus"), /My syllabus/);
});

test("each preset generates an offline blueprint and keeps the requested subject and grade", async (t) => {
  for (const name of ["GEMINI_API_KEY", "OPENAI_API_KEY"]) {
    const old = process.env[name];
    delete process.env[name];
    t.after(() => {
      if (old !== undefined) process.env[name] = old;
    });
  }
  t.mock.method(globalThis, "fetch", async (_, options) =>
    POST(
      new Request("http://localhost/api/generate-paper", {
        method: "POST",
        body: options.body,
      }),
    ),
  );
  for (const config of catalog) {
    const grade = config.category === "Commerce" ? 12 : 10;
    const subject = config.name;
    const chapters = chaptersFor(grade, subject, config);
    assert.ok(chapters.length, subject);
    const paper = await assemble(
      {
        ...defaults,
        grade,
        subject,
        subjectConfig: config,
        chapters,
        target: 20,
        source: "ai",
        mix: "Medium",
        mixed: true,
        count: false,
        blueprint: true,
        bookPreferences: {
          selectedBooks: availableBooks(subject, grade).slice(0, 1),
          customBook: "",
          intensity: "heavy",
        },
      },
      [],
    );
    assert.equal(total(paper.questions), 20, subject);
    assert.ok(
      paper.questions.every(
        (q) => q.subject === subject && q.grade === grade && q.answer.trim(),
      ),
      subject,
    );
    assert.ok(paper.questions.filter((q) => q.bookSource).length >= 7, subject);
  }
});
test("custom subject intake stays local even for legacy clients", async (t) => {
  const { POST: ingest } = require("../src/app/api/ingest/route.ts");
  const outbound = t.mock.method(globalThis, "fetch", async () => {
    throw Error("Unexpected network call");
  });
  const res = await ingest(
    new Request("http://localhost/api/ingest", {
      method: "POST",
      headers: { "x-ai-key": crypto.randomUUID(), "x-ai-provider": "Gemini" },
      body: JSON.stringify({
        text: "Robotics: Explain the feedback loop.",
        activeSubjects: ["Robotics"],
      }),
    }),
  );
  const data = await res.json();
  assert.equal(data.mode, "Local");
  assert.equal(data.questions[0].subject, "Robotics");
  assert.equal(outbound.mock.callCount(), 0);
});
