const { test } = require("node:test");
const assert = require("node:assert/strict");
const { finish } = require("../src/lib/grading");
const { parseLocal } = require("../src/lib/ai");
function score(answer, marks, response, extra = {}) {
  return finish({
    questions: [
      {
        answer,
        marks,
        questionType:
          marks === 4 ? "Case-Study" : marks === 5 ? "Long" : "Short",
        ...extra,
      },
    ],
    answers: [response],
    self: {},
    started: Date.now(),
    minutes: 30,
  }).scores[0];
}
test("audit 1: omitted units count, incompatible stated units do not", () => {
  assert.equal(score("28 m", 2, "28"), 2);
  for (const unit of [
    "cm",
    "km",
    "kg",
    "g",
    "A",
    "mA",
    "V",
    "Ω",
    "s",
    "min",
    "₹",
    "Rs.",
    "°",
    "%",
    "sq. units",
    "cm²",
    "m²",
  ])
    assert.equal(score("28 " + unit, 2, "28"), 2, unit);
  assert.equal(score("28 m", 2, "28 cm"), 0);
  assert.equal(score("28 m²", 2, "280000 cm²"), 2);
  assert.equal(score("Rs. 15,000", 2, "15000"), 2);
});
test("audit 2: prose with many intermediate values", () => {
  assert.equal(
    score(
      "192 m",
      3,
      "The sides sum to 382 m and product is 36480. Solving x^2 - 382x + 36480 = 0 gives 190 m and 192 m, so the longer side is 192 m.",
    ),
    3,
  );
  assert.equal(
    score(
      "192 m",
      3,
      "The sides are 192 and 190, so the longer side is 190 m.",
    ),
    0,
  );
  assert.equal(score("x=3 or 4", 3, "Factoring gives x=4 or x=3"), 3);
});
test("audit 3: score the total and bind each wrong estimate to its own error", () => {
  const q = {
    markingRubric: [
      "[1M] Identify using row 3 as row 1 in 363.",
      "[1M] Identify using six gaps in 318.",
    ],
  };
  const response =
    "Row 1 has 38 seats, so the first six rows have 303 seats. 363 comes from using row 3 as row 1, and 318 comes from using six gaps.";
  assert.equal(score("303", 5, response, q), 5);
  assert.equal(
    score(
      "303. 363 comes from using row 3 as row 1. 318 comes from using six gaps.",
      5,
      response,
    ),
    5,
  );
  assert.equal(score("303", 5, "303", q), 3);
  assert.equal(
    score(
      "303",
      5,
      "303. 318 comes from using row 3 as row 1. 363 comes from using six gaps.",
      q,
    ),
    3,
  );
});
test("audit 4: score each labelled case subpart once", () => {
  const model =
    "(a) Side lengths are roots of a quadratic. (b) 84 m. (c) The error is finding the difference.";
  assert.equal(
    score(
      model,
      4,
      "(a) ... (b) 84 m. (c) The error is finding the difference (84 - 80 = 4 m) instead of the longer side.",
    ),
    3,
  );
  assert.equal(score(model, 4, "(c) 84 m (b) 4 m"), 0);
  assert.equal(score(model, 4, "(b) 84 (b) 4"), 0);
});
test("audit: Indian journal entry with credit and carriage", () => {
  const items = parseLocal(
    "Journalise the following transaction: Purchased goods from Ram for Rs. 15,000 on credit and paid Rs. 500 cash for carriage inward.",
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].subject, "Accountancy");
  assert.equal(items[0].chapter, "Journal Entries");
});
test("written credit binds variables and evaluates explicit reasoning", () => {
  assert.equal(score("x=2 and y=5", 4, "Eliminating x gives y=5 and x=2"), 4);
  assert.equal(score("x=2 and y=5", 4, "x=5 and y=2"), 0);
  assert.equal(score("3x", 2, "3"), 0);
  assert.equal(score("50 m because speed is constant", 5, "50"), 3);
  assert.equal(
    score(
      "50 m because speed is constant",
      5,
      "50 because the speed is constant",
    ),
    5,
  );
});
test("French chapter prompts stay in French across mark values", () => {
  const { domainQuestion } = require("../src/lib/domainQuestion");
  for (const marks of [1, 2, 3, 4, 5]) {
    const items = ["Les Verbes", "Production écrite", "Compréhension"].map(
      (chapter) =>
        domainQuestion(
          { grade: 10, subject: "French", chapter, marks, difficulty: "Hard" },
          0,
          5,
          "Hard",
        ),
    );
    assert.equal(new Set(items.map((q) => q.casePassage || q.prompt)).size, 3);
    for (const q of items)
      assert.doesNotMatch(
        q.prompt,
        /evidence|interpretation|conclusion against/i,
      );
  }
});
