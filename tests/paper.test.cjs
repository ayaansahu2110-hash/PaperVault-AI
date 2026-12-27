const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  plan,
  mixes,
  chaptersFor,
  total,
  makePaper,
  start,
  revision,
} = require("../src/lib/paper");
const { subjects } = require("../src/lib/types");
const { localQuestion } = require("../src/lib/localPaper");
const { seedData } = require("../src/lib/seedData");
const { finish, earned } = require("../src/lib/grading");
const { sections } = require("../src/lib/pdfExport");
const seed = seedData().questions;
const base = {
  grade: 10,
  subject: "Mathematics",
  chapters: chaptersFor(10, "Mathematics"),
  target: 20,
  count: false,
  mix: "Balanced",
  mixed: true,
};
test("all grades, subjects, mixes and fixed sizes have exact totals and sections", () => {
  for (const grade of [8, 9, 10, 11, 12])
    for (const subject of subjects)
      for (const mix of mixes)
        for (const target of [20, 40, 80]) {
          const items = seed.filter(
            (q) => q.subject === subject && q.grade === grade,
          );
          const { slots, saved } = plan(
            {
              ...base,
              grade,
              subject,
              mix,
              target,
              chapters: chaptersFor(grade, subject),
            },
            items,
          );
          const qs = [...saved, ...slots.map((s, i) => localQuestion(s, i, 3))];
          assert.equal(total(qs), target);
          assert.equal(new Set(qs.map((q) => q.id)).size, qs.length);
          assert.equal(sections(makePaper("Practice", qs, "test")).length, 4);
          for (const q of qs) {
            assert.equal(q.grade, grade);
            assert.equal(q.subject, subject);
            assert.ok(q.answer && q.misconception);
            if (q.marks === 1) {
              assert.equal(new Set(q.options).size, 4);
              assert.ok(q.options.includes(q.answer));
            }
          }
        }
});
test("custom counts, saved-only shortage and exact subset", () => {
  const pool = seed.filter((q) => q.subject === "Mathematics");
  const savedOnly = { ...base, mixed: false };
  assert.ok(plan(savedOnly, pool).error);
  const pick = plan({ ...savedOnly, count: true, target: 4 }, pool);
  assert.equal(pick.saved.length, 4);
  assert.equal(pick.slots.length, 0);
  const exact = plan(savedOnly, [
    ...pool,
    ...pool.map((q) => ({ ...q, id: q.id + "b" })),
  ]);
  assert.equal(total(exact.saved), 20);
  const mixed = plan({ ...base, count: true, target: 13 }, pool);
  assert.equal(mixed.slots.length + mixed.saved.length, 13);
});
test("grading keeps blank answers at zero and limits revision to missed topics", () => {
  const questions = plan(
    { ...base, count: true, target: 4, mixed: false },
    seed,
  ).saved;
  const exam = start(makePaper("Math", questions, "test"));
  exam.answers[0] = questions[0].answer;
  exam.answers[1] = "Partial answer";
  exam.self[1] = 1;
  exam.self[2] = 3;
  exam.answers[3] = questions[3].answer;
  const a = finish(exam);
  assert.equal(earned(a), questions[0].marks + 1 + questions[3].marks);
  assert.equal(a.scores[2], 0);
  const retry = revision(a);
  assert.equal(retry.questions.length, 5);
  assert.ok(
    retry.questions.every((q) =>
      questions.some(
        (v, i) =>
          a.scores[i] < v.marks &&
          v.topic === q.topic &&
          v.chapter === q.chapter,
      ),
    ),
  );
});
