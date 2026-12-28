const test = require("node:test");
const assert = require("node:assert/strict");
const { runBenchmark, fixtures } = require("../src/lib/benchmark");
const { duplicateIds } = require("../src/lib/questions");
const { cognitiveProfile, independence } = require("../src/lib/diagnostics");
const { progress } = require("../src/lib/mastery");
const { seedData } = require("../src/lib/seedData");
const { finish } = require("../src/lib/grading");
const { start, makePaper, plan } = require("../src/lib/paper");
const { migrate } = require("../src/lib/backup");
const { serializeVault } = require("../src/lib/storage");
const seed = seedData();
const question = seed.questions[0];
test("the published benchmark matches 18 independent labels across 11 inputs", () => {
  const r = runBenchmark();
  assert.equal(r.rows.length, 11);
  assert.deepEqual(
    [
      r.expected,
      r.found,
      r.classified,
      r.tagged,
      r.typed,
      r.repeats,
      r.detected,
      r.falseFlags,
      r.extras,
    ],
    [18, 18, 18, 18, 18, 2, 2, 0, 0],
  );
  assert.ok(r.rows.every((row) => row.ok));
  assert.ok(Number.isFinite(r.average) && r.average >= 0);
});
test("a wrong label or a missing question lowers measured scores", () => {
  const r = runBenchmark([
    {
      ...fixtures[1],
      expected: [
        ["Define velocity.", "Biology", "The Cell", 3, "Medium", "Short"],
        ["Missing question", "Physics", "Motion", 1, "Easy", "Short", true],
      ],
    },
  ]);
  assert.deepEqual(
    [r.found, r.classified, r.tagged, r.detected, r.extras],
    [1, 0, 0, 0, 1],
  );
  assert.equal(r.rows[0].ok, false);
});
test("duplicate routing preserves decimal points and assertion boundaries", () => {
  const q = { ...question, prompt: "Find 1.5 m." };
  const ar = {
    ...question,
    questionType: "Assertion-Reason",
    assertionReason: { assertion: "A", reason: "BC" },
  };
  const ids = duplicateIds(
    [q, ar],
    [
      { ...q, id: "again", prompt: " FIND   1.5 m?" },
      { ...q, id: "new", prompt: "Find 15 m." },
      {
        ...ar,
        id: "distinct",
        assertionReason: { assertion: "AB", reason: "C" },
      },
      { ...ar, id: "same" },
    ],
  );
  assert.deepEqual([...ids], ["again", "same"]);
});
test("a selected chapter cannot draw from another class or chapter", () => {
  const settings = {
    grade: 10,
    subject: "Physics",
    chapters: ["Electricity"],
    target: 20,
    blueprint: true,
    count: false,
    mixed: true,
    mix: "Balanced",
  };
  const p = plan(settings, seed.questions);
  assert.ok(p.saved.length > 0 && p.slots.length > 0);
  assert.ok(
    [...p.saved, ...p.slots].every(
      (q) =>
        q.chapter === "Electricity" &&
        q.grade === 10 &&
        q.subject === "Physics",
    ),
  );
});
test("Bloom accuracy counts full credit only and distinguishes untested levels", () => {
  const questions = ["Apply", "Apply", "Understand", "Analyze"].map(
    (bloomLevel) => ({ ...question, marks: 2, bloomLevel }),
  );
  const attempt = { questions, scores: [2, 1, 0, 2] };
  assert.deepEqual(
    cognitiveProfile([attempt]).map((x) => x.p),
    [null, 0, 50, 100, null],
  );
  assert.ok(cognitiveProfile([]).every((x) => x.p === null));
});
test("independence weights assistance, partial marks and ignores later review", () => {
  const a = {
    questions: Array(4).fill({ ...question, marks: 2 }),
    scores: [2, 2, 2, 2],
    hints: { 1: 1, 2: 2, 3: 3 },
    reviewHints: { 0: 3 },
  };
  assert.deepEqual(independence(a), { score: 63, counts: [1, 1, 1, 1] });
  a.scores[0] = 1;
  assert.equal(independence(a).score, 50);
  for (const [index, value] of [100, 75, 50, 25].entries())
    assert.equal(
      independence({
        questions: [question],
        scores: [question.marks],
        hints: { 0: index },
      }).score,
      value,
    );
});
test("grading routes blank, incorrect and partial answers to review, retaining prior choices", () => {
  const exam = start(
    makePaper("Test", Array(4).fill({ ...question, marks: 2 }), "Practice"),
  );
  exam.answers = { 0: question.answer, 1: "x = 9", 3: "Incomplete" };
  exam.self = { 3: 0.5 };
  const attempt = finish(exam);
  assert.deepEqual(attempt.scores, [2, 0, 0, 0.5]);
  assert.deepEqual(
    progress([attempt]).review.map((m) => m.response),
    ["x = 9", "", "Incomplete"],
  );
});
test("portable JSON round-trips grades and hints, accepting empty batches but rejecting broken references and grades", () => {
  const vault = { ...seed, studyHints: { [question.id]: 2 } };
  const backup = JSON.parse(serializeVault(vault));
  const restored = migrate(backup, true);
  assert.deepEqual(restored.studyHints, vault.studyHints);
  assert.deepEqual(
    restored.questions.map((q) => q.grade),
    seed.questions.map((q) => q.grade),
  );
  const noBatches = migrate({ ...backup, batches: [] }, true);
  assert.equal(noBatches.questions.length, seed.questions.length);
  assert.ok(
    noBatches.questions.every((q) =>
      noBatches.batches.some((b) => b.id === q.batchId),
    ),
  );
  assert.throws(() =>
    migrate({ ...backup, batches: backup.batches.slice(1) }, true),
  );
  backup.questions[0].grade = 13;
  assert.throws(() => migrate(backup, true));
});

test("a wrong type alone lowers marks/type accuracy", () => {
  const sample = structuredClone(fixtures[1]);
  sample.expected[0][5] = "Long";
  const result = runBenchmark([sample]);
  assert.equal(result.typed, 1);
  assert.equal(result.tagged, 2);
  assert.equal(result.rows[0].ok, false);
});
