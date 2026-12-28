const { test } = require("node:test");
const assert = require("node:assert/strict");
const { guestProfile } = require("../src/lib/guest");
const { seedData } = require("../src/lib/seedData");
const { makePaper, start } = require("../src/lib/paper");
const { finish } = require("../src/lib/grading");
const { independence } = require("../src/lib/diagnostics");
const { duplicateIds, toQuestion } = require("../src/lib/questions");
const { parseLocal } = require("../src/lib/ai");
const vault = seedData();
function exam(id) {
  return start(
    makePaper(
      "Physics",
      [vault.questions.find((q) => q.id === id)],
      "Practice",
    ),
  );
}
function score(id, text) {
  return finish({ ...exam(id), answers: { 0: text } }).scores[0];
}
test("Guest setup validates preferences and isolates the demo identity", () => {
  const guest = { full_name: "Maya", class_level: 9, board: "ICSE" };
  assert.deepEqual(guestProfile(guest), guest);
  assert.equal(guestProfile({ ...guest, full_name: " " }).full_name, "Student");
  assert.deepEqual(guestProfile(guest, true), {
    full_name: "Demo Student",
    class_level: 10,
    board: "CBSE",
  });
  assert.equal(vault.active, undefined);
});
test("Q2 textbook definition and spaced Ohm equations earn 1/1", () => {
  for (const answer of [
    "At constant temperature the current through a conductor is directly proportional to the potential difference across it. V = I R",
    "V=I*R",
    "V=IR",
    "Current is proportional to voltage at fixed temperature.",
  ])
    assert.equal(score("physics-5", answer), 1);
  assert.equal(
    score(
      "physics-5",
      "Current is inversely proportional to voltage at fixed temperature.",
    ),
    0,
  );
});
test("Q7 series of equalities for parallel branches earns 3/3", () => {
  for (const answer of [
    "R_eq = 2 ohms, so I = 12 / 2 = 6 A",
    "R = 2 Ω and I = 6 A",
  ])
    assert.equal(score("physics-1", answer), 3);
});
test("Parallel intermediate result alone cannot earn full marks", () => {
  assert.equal(score("physics-1", "R = 2 Ω and I = 12 A"), 1);
});
test("A new exam starts independent even after a study reveal", () => {
  const q = vault.questions[0];
  const paper = {
    ...makePaper("Revision", [q], "Practice"),
    studyHints: { [q.id]: 3 },
    hints: { 0: 3 },
  };
  const fresh = start(paper);
  assert.equal(
    independence(finish({ ...fresh, answers: { 0: q.answer } })).score,
    100,
  );
});
test("All three messy Physics worksheet imports are duplicates on first run", () => {
  const input =
    "Class 10 Physics\n[09:41] Riya: Q1) State Ohm’s law. [1M]\n2. A 6 V battery drives 0.5 A through a resistor. Find its resistance. (2 marks)\n• calc resistantce of a resistor carrying 250 mA across 3V? [3M] Ans: 12 Ω";
  const qs = parseLocal(input).map((item, i) => toQuestion(item, "sample", i));
  assert.equal(duplicateIds(vault.questions, qs).size, 3);
  assert.match(qs[2].misconception, /0\.25 A/);
});
