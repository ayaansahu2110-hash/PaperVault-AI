const { test } = require("node:test");
const assert = require("node:assert/strict");
const { withDemoHistory } = require("../src/lib/storage");
const { progress, markMastered } = require("../src/lib/mastery");
const { revisionPaper } = require("../src/lib/paper");
const { printDefaults } = require("../src/lib/pdfExport");
const data = withDemoHistory({ questions: [], batches: [] });

test("demo is additive, covers eight chapters and cannot double-seed", () => {
  assert.equal(data.attempts.length, 4);
  assert.deepEqual(data.questions, []);
  assert.equal(withDemoHistory(data), data);
  const { mastery, review } = progress(data.attempts);
  assert.equal(mastery.flatMap((m) => m.chapters).length, 8);
  assert.equal(review.length, 13);
  const math = data.attempts.find((a) => a.id === "demo-math");
  assert.match(math.questions[7].misconception, /rectangle/);
  assert.match(math.answers[8], /129/);
  assert.equal(math.scores[8], 0);
  assert.match(math.questions[8].answer, /126/);
  assert.equal(review[0].response, "3 Ω");
  for (const { chapters, label } of mastery)
    for (const chapter of chapters) {
      if (chapter.accuracy >= 80) continue;
      const paper = revisionPaper(chapter.missed, label);
      assert.equal(paper.questions.length, 5);
      assert.ok(
        paper.questions.every(
          (q) => q.chapter === chapter.name && label.startsWith(q.subject),
        ),
      );
    }
});
test("mastery state is per attempt, reversible and independent of grades", () => {
  const before = progress(data.attempts),
    item = before.review[0];
  const next = markMastered(data.attempts, item, true);
  assert.equal(progress(next).review.length, before.review.length - 1);
  assert.deepEqual(progress(next).mastery, before.mastery);
  assert.deepEqual(progress(markMastered(next, item, false)), before);
  const retry = { ...data.attempts[0], id: "retry" };
  assert.equal(progress([retry, ...next]).review[0].attemptId, "retry");
});
test("full-credit boundaries and grade separation", () => {
  const q = data.attempts[0].questions[0];
  const attempt = (grade, n, k) => ({
    questions: Array.from({ length: n }, () => ({ ...q, grade })),
    scores: Array.from({ length: n }, (_, i) => (i < k ? q.marks : 0)),
    answers: {},
  });
  const { mastery } = progress([
    attempt(8, 2, 1),
    attempt(9, 5, 4),
    attempt(10, 3, 1),
  ]);
  assert.deepEqual(
    mastery.map((m) => m.chapters[0].tone),
    ["medium", "easy", "hard"],
  );
});
test("printing uses local date and leaves original attempt unchanged", () => {
  const form = printDefaults(data.attempts[0], new Date(2026, 0, 4));
  assert.equal(form.date, "2026-01-04");
  form.subject = "Science";
  assert.equal(data.attempts[0].questions[0].subject, "Physics");
});
