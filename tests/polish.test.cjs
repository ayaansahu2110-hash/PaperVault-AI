const test = require("node:test");
const assert = require("node:assert/strict");
const { finish } = require("../src/lib/grading");
const { makePaper, start } = require("../src/lib/paper");
const { seedData, demoMathItems } = require("../src/lib/seedData");
const { parseLocal } = require("../src/lib/ai");
const { duplicateIds, toQuestion, addBatch } = require("../src/lib/questions");
const { POST } = require("../src/app/api/grade/route");
const seed = seedData(0);
const math = (id) => seed.questions.find((q) => q.id === id);
const width = {
  ...math("math-0"),
  answer: "Width is 12 m and length is 15 m",
  marks: 3,
};
const term = {
  ...demoMathItems()[1],
  answer: "39. The proposed result is 3 too low...",
};
const sum = demoMathItems()[1];
const score = (q, response) =>
  finish({
    ...start(makePaper("Test", [q], "Practice")),
    answers: { 0: response },
  }).scores[0];
for (const [title, q, response, marks] of [
  ["bare result", math("math-4"), "20", 2],
  ["concise estimate comparison", term, "39, 3 too low", 5],
  ["dimensions without working", width, "w = 12 m and length = 15 m", 3],
  ["dual sign", math("math-1"), "k = ±6", 2],
  [
    "dimensions with working",
    width,
    "w(w + 3) = 180, so w = 12 m and length = 15 m.",
    3,
  ],
  [
    "AP comparison with justification",
    term,
    "39. The proposed result of 36 is 3 too low because a_9 = 7 + 8*4 = 39.",
    5,
  ],
  [
    "AP sum and overestimate",
    sum,
    "Sum S7 = 7/2 * (2*3 + 6*5) = 126. The student's report of 129 is incorrect; it is 3 too high.",
    5,
  ],
])
  test(title, () => assert.equal(score(q, response), marks));
test("partial credit keeps direction, labels, units and negation significant", () => {
  assert.equal(score(width, "Width = 1200 cm and length is 15 m"), 3);
  assert.equal(score(width, "Width = 15 m and length = 12 m"), 0);
  assert.equal(score(width, "width is 12 m and length is 15 cm"), 1.5);
  assert.equal(score(term, "39. The estimate is 3 too high."), 4);
  assert.equal(score(term, "39, 3 too high"), 4);
  assert.equal(score(term, "29, 3 too low"), 2);
  assert.equal(score(sum, "129. The result is correct."), 0);
  assert.equal(score(math("bio-0"), "Bile emulsifies fats."), 1);
  assert.equal(score(math("bio-0"), "Bile does not emulsify fats."), 0);
});
test("clean milliamp worksheet and skip repeats within and between batches", () => {
  const [raw] = parseLocal(
    "calc resistantce of a resistor carrying 250 mA across 3V? [3M]",
  );
  assert.match(raw.originalText, /resistantce/);
  assert.match(raw.questionText, /^Calculate resistance/);
  assert.match(raw.socraticHints[1], /1,000/);
  assert.match(raw.misconceptionHint, /0.25 A/);
  assert.equal(raw.correctAnswer, "12 Ω");
  const q = toQuestion(raw, "a", 0),
    copy = toQuestion(raw, "a", 1);
  assert.deepEqual([...duplicateIds([], [q, copy])], [copy.id]);
  assert.deepEqual([...duplicateIds([q], [copy])], [copy.id]);
  assert.equal(addBatch(seed, { id: "a" }, []), seed);
});
test("legacy grading endpoint validates input and defers scoring to the browser", async () => {
  const submit = (items) =>
    POST(
      new Request("http://localhost/api/grade", {
        method: "POST",
        body: JSON.stringify({ items }),
      }),
    );
  assert.equal((await submit([])).status, 400);
  const result = await submit([
    {
      question: "Find n",
      response: "20",
      model: "n=20",
      rubric: ["match"],
      marks: 2,
    },
  ]);
  assert.deepEqual(await result.json(), { mode: "Offline" });
});
