const test = require("node:test");
const assert = require("node:assert/strict");
const { seedData } = require("../src/lib/seedData");
const { parseLocal } = require("../src/lib/ai");
const { migrate, mergeVault } = require("../src/lib/backup");
const { makePaper, plan, total, assemble, start } = require("../src/lib/paper");
const { localQuestion } = require("../src/lib/localPaper");
const { readCode, shareCode } = require("../src/lib/share");
const { sections } = require("../src/lib/pdfExport");
const { withDemoHistory } = require("../src/lib/storage");
const { targeted } = require("../src/lib/targeted");
const seed = seedData(0);
test("curriculum has four subjects per grade, guided hints and marking totals", () => {
  assert.deepEqual(seedData(0), seed);
  assert.equal(seed.questions.length, 38);
  assert.equal(seed.questions.filter((q) => q.grade === 10).length, 18);
  for (let g = 8; g <= 12; g++)
    assert.equal(
      new Set(seed.questions.filter((q) => q.grade === g).map((q) => q.subject))
        .size,
      4,
    );
  for (const q of seed.questions) {
    assert.equal(q.socraticHints.length, 2);
    assert.ok(q.prerequisiteConcepts.length);
    assert.equal(
      q.markingRubric.reduce(
        (n, s) => n + Number(s.match(/\[([\d.]+)M\]/)[1]),
        0,
      ),
      q.marks,
    );
  }
  assert.ok(seed.questions.filter((q) => q.casePassage).length >= 2);
  assert.equal(targeted("Signed products", seed.questions[0]).length, 3);
});
test("legacy questions, active and completed work migrate without restoring deleted items", () => {
  const v = withDemoHistory(seed);
  const q = { ...seed.questions[0], prompt: "An edited question" };
  for (const key of [
    "questionType",
    "socraticHints",
    "prerequisiteConcepts",
    "bloomLevel",
    "markingRubric",
  ])
    delete q[key];
  const old = {
    questions: [q],
    batches: seed.batches.slice(0, 4),
    active: start(makePaper("Test", [q], "Saved vault")),
    attempts: v.attempts,
  };
  old.attempts[0].questions[0] = q;
  const updated = migrate(old);
  for (const entry of [
    updated.questions[0],
    updated.active.questions[0],
    updated.attempts[0].questions[0],
  ]) {
    assert.equal(entry.prompt, q.prompt);
    assert.equal(entry.socraticHints.length, 2);
  }
  assert.ok(!updated.questions.some((q) => q.id === "math-1"));
  assert.equal(
    mergeVault(updated, updated).questions.length,
    updated.questions.length,
  );
  const backup = JSON.parse(
    JSON.stringify({
      ...updated,
      version: 1,
      exportedAt: new Date().toISOString(),
    }),
  );
  assert.equal(migrate(backup, true).attempts.length, 4);
  assert.throws(() => migrate({ ...backup, unexpected: true }, true));
  backup.attempts[0].scores = [];
  assert.throws(() => migrate(backup, true));
});
test("explicit markers survive lowercase bullets, paragraphs, assertions and mark suffixes", () => {
  const q = parseLocal(
    "Class 10 Physics\n[09:41] Riya: Q1) State Ohm's law. [1M]\n2. A 6 V battery drives 0.5 A through a resistor. Find its resistance. (2 marks)\n• calc resistantce of a resistor carrying 250 mA across 3V? [3M] Ans: 12 Ω\n\n4. Assertion (A): Dry HCl gas does not turn dry blue litmus red.\nReason (R): HCl forms hydronium ions without water. [1M]\n\nexplain photosynthesis [5M]",
  );
  assert.deepEqual(
    q.map((v) => v.marks),
    [1, 2, 3, 1, 5],
  );
  assert.equal(q[2].correctAnswer, "12 Ω");
  assert.equal(q[3].questionType, "Assertion-Reason");
  assert.ok(q[3].options.includes(q[3].correctAnswer));
  assert.equal(q[4].subject, "Biology");
});
test("blueprints, optional choices, and portable, exact shared snapshots", async (t) => {
  t.mock.method(globalThis, "fetch", async (_, init) =>
    Response.json({
      mode: "local",
      questions: JSON.parse(init.body).slots.map((s, i) =>
        localQuestion(s, i, 5),
      ),
    }),
  );
  for (const [target, minutes] of [
    [20, 30],
    [40, 90],
    [80, 180],
  ]) {
    const settings = {
      subject: "Mathematics",
      grade: 10,
      chapters: ["Quadratic Equations", "Arithmetic Progressions"],
      mix: "Balanced",
      count: false,
      mixed: true,
      blueprint: true,
      target,
      choice: true,
    };
    const { saved } = plan(settings, seed.questions);
    assert.ok(
      saved.every((q) => q.grade === 10 && q.subject === settings.subject),
    );
    const paper = await assemble(settings, seed.questions);
    assert.equal(total(paper.questions), target);
    assert.equal(paper.minutes, minutes);
    assert.equal(sections(paper).length, 5);
    assert.deepEqual(
      new Set(paper.questions.map((q) => q.questionType)),
      new Set(["MCQ", "Assertion-Reason", "Short", "Long", "Case-Study"]),
    );
    for (const [i, q] of paper.questions.entries()) {
      if ([3, 5].includes(q.marks)) {
        const alt = paper.alternatives[i];
        assert.equal(q.marks, alt.marks);
        assert.equal(q.chapter, alt.chapter);
        assert.notEqual(q.prompt, alt.prompt);
      }
      if (q.marks === 4) assert.ok(q.casePassage);
    }
    const url = new URL(shareCode(paper), "https://example.org");
    const copy = readCode(url.searchParams.get("shared") + url.hash.slice(1));
    assert.deepEqual(
      JSON.parse(JSON.stringify(copy)),
      JSON.parse(JSON.stringify(paper)),
    );
  }
  assert.throws(() => readCode("not-a-paper"));
});
