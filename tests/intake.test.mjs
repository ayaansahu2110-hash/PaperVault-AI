// Run against a local no-key server with node --test tests/intake.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
const endpoint = new URL(
  "/api/ingest",
  process.env.TEST_URL || "http://127.0.0.1:3000",
);
function post(payload) {
  return fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}
test("the one-click sample is reproducible and includes four subjects", async () => {
  const a = await (await post({ sample: true })).json();
  const b = await (await post({ sample: true })).json();
  assert.deepEqual(a, b);
  assert.equal(a.questions.length, 4);
  assert.equal(new Set(a.questions.map((q) => q.subject)).size, 4);
  assert.ok(
    a.questions.every(
      (q) => q.correctAnswer && q.misconceptionHint && q.source === "uploaded",
    ),
  );
});
test("chat headings, equations, MCQ choices and unfamiliar topics", async () => {
  const text = `Class 9 Maths worksheet
[9:00 PM, 10/12/2026] Student: Q1. Solve x + 2 = 7.
2) Define photosynthesis.
3. What is the pH of pure water? A) 2 B) 4 C) 7 D) 9
4. Explain the process of electrolysis. [4 marks]
5. Name the author of the poem.`;
  const { questions: q, mode } = await (await post({ text })).json();
  assert.equal(mode, "Local");
  assert.equal(q.length, 5);
  assert.equal(q[0].questionText, "Solve x + 2 = 7.");
  assert.equal(q[1].subject, "Biology");
  assert.equal(q[2].questionType, "MCQ");
  assert.deepEqual(q[2].options, ["2", "4", "7", "9"]);
  assert.equal(q[3].subject, "Chemistry");
  assert.equal(q[3].difficulty, "Hard");
  assert.equal(q[4].subject, "Unclassified");
  assert.ok(q.every((item) => item.classLevel === 9));
});
test("empty input never creates an empty batch", async () => {
  assert.equal((await post({ pdfText: "   " })).status, 422);
});
