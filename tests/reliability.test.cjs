const { test } = require("node:test");
const assert = require("node:assert/strict");
const { finish } = require("../src/lib/grading.ts");
const { start, makePaper, revisionPaper } = require("../src/lib/paper.ts");
const { seedData } = require("../src/lib/seedData.ts");
const { progress } = require("../src/lib/mastery.ts");
const { parseLocal } = require("../src/lib/ai.ts");
const seed = seedData(0).questions;

function attempt(pairs) {
  const questions = pairs.map(([answer], i) => ({
    ...seed[0],
    id: String(i),
    answer,
    questionType: i % 2 ? "Short" : "Long",
  }));
  const exam = start(makePaper("Grading", questions, "test"));
  pairs.forEach(([, value], i) => {
    exam.answers[i] = value;
  });
  return finish(exam);
}
test("written answers accept complete results, symbols, key terms and equivalent units", () => {
  const result = attempt([
    ["n = 20", "20"],
    [seed.find((q) => q.id === "math-4").answer, "20."],
    ["x = 3 or 4", "3, 4"],
    [seed[0].answer, "{4, 3}"],
    ["k = ±6", "-6 and 6"],
    ["x = 3 or 4", "x=4 or x=3"],
    ["R = V/I = 12 Ω.", "12 ohms"],
    ["12 Ω", "12"],
    ["0.5 A", "500 mA"],
    ["-1.5 m", "−150 cm"],
    ["36 km/h", "10 m/s"],
    ["7 − 11 = −4.", "-4"],
    ["$V=IR$", "V = I × R"],
    ["$x = \\frac{1}{2}$", "0.5"],
    ["The nucleus", "nucleus."],
    ["Ampere (A)", "ampere"],
  ]);
  assert.deepEqual(
    progress([result]).review.map((m) => m.response),
    [],
  );
});
test("partial roots, intermediate values, negation and incorrect units stay in Needs Review", () => {
  const result = attempt([
    ["5 + 4(n − 1) = 81 gives n = 20.", "81"],
    ["x = 3 or 4", "3"],
    ["k = ±6", "6"],
    ["x=20", "y=20"],
    ["0.5 A", "500 A"],
    ["12 Ω", "12 V"],
    ["12 Ω", "-12 Ω"],
    ["V = IR", "V = I/R"],
    ["Plants respire", "Plants do not respire"],
    ["x=20", "120"],
    ["n=20", ""],
    ["20. The proposed result is 3 too high.", "20"],
    ["0.5", "1/0"],
  ]);
  assert.equal(progress([result]).review.length, result.questions.length);
});
test("the local parser preserves case subparts, handles simple equations and fills coaching fields", () => {
  const qs = parseLocal(
    "Class 9 Maths\n1. Solve 4x + 2 = 10. [2M]\n2. Solve x² - 5x + 6 = 0. (3 marks)\n3. Case Study: A cyclist covers 10 km in 2 h. [4M]\n(a) Find the speed.\n(b) Explain the units.",
  );
  assert.equal(qs.length, 3);
  assert.equal(qs[0].correctAnswer, "x = 2");
  assert.equal(qs[1].correctAnswer, "x = 2 or 3");
  assert.equal(qs[2].questionType, "Case-Study");
  assert.ok(!qs[2].options);
  assert.match(qs[2].questionText, /\(b\)/);
  for (const q of qs) {
    assert.equal(q.classLevel, 9);
    assert.ok(
      q.bloomLevel &&
        q.misconceptionHint &&
        q.markingRubric.length &&
        q.prerequisiteConcepts.length,
    );
    assert.equal(q.socraticHints.length, 2);
  }
});
test("fallback revision questions never paste solutions into their prompt", () => {
  const q = {
    ...seed[0],
    chapter: "User worksheet",
    answer: "hidden solution",
    misconception: "hidden clue",
  };
  const revision = revisionPaper([q], "test");
  for (const item of revision.questions)
    assert.doesNotMatch(item.prompt, /hidden/);
});
