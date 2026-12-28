const test = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const { POST } = require("../src/app/api/assistant/route");
const { respond } = require("../src/lib/coachEngine");
const { saveCapture, weakChapters, imageLimit } = require("../src/lib/coach");
const { migrate } = require("../src/lib/backup");
const studentContext = {
  classLevel: 9,
  board: "ICSE",
  activeSubjects: ["Mathematics"],
  weakChapters: [],
};
const base = {
  messages: [{ role: "user", content: "Solve 4x + 2 = 18" }],
  studentContext,
  mode: "coach",
};
function post(changes = {}) {
  return POST(
    new Request("http://localhost/api/assistant", {
      method: "POST",
      body: JSON.stringify({ ...base, ...changes }),
    }),
  );
}
test("study coach rejects malformed, oversized and mismatched payloads", async () => {
  for (const input of [
    { mode: "other" },
    { messages: [] },
    { studentContext: { ...studentContext, classLevel: 7 } },
    { imageBase64: "xyz", imageMimeType: "image/png" },
    { imageBase64: "YWJj", imageMimeType: "image/gif" },
    { imageBase64: "YWJj", imageMimeType: "image/jpeg" },
    { messages: [{ role: "system", content: "test" }] },
  ]) {
    assert.equal((await post(input)).status, 400);
  }
  assert.equal(
    (
      await post({
        imageBase64: Buffer.alloc(imageLimit + 1).toString("base64"),
        imageMimeType: "image/png",
      })
    ).status,
    413,
  );
  assert.equal((await post({ currentPage: "/test/run?x=1" })).status, 403);
});
test("local coach holds back the answer, then solves in context without an outbound call", async (t) => {
  const spy = t.mock.method(globalThis, "fetch", async () => {
    throw Error("Unexpected request");
  });
  const first = await (await post()).json();
  assert.equal(first.detectedQuestion.modelAnswer, "x = 4");
  assert.equal(first.detectedQuestion.classLevel, 9);
  assert.doesNotMatch(first.replyMarkdown, /x\s*=\s*4/);
  assert.equal(first.detectedQuestion.socraticHints.length, 2);
  const final = await (
    await post({
      mode: "solve",
      messages: [
        ...base.messages,
        { role: "assistant", content: first.replyMarkdown },
        { role: "user", content: "Show the steps" },
      ],
    })
  ).json();
  assert.match(final.replyMarkdown, /x = 4/);
  assert.match(final.replyMarkdown, /Common mistake/);
  assert.equal(spy.mock.callCount(), 0);
  const unsupported = respond({
    ...base,
    mode: "solve",
    messages: [
      {
        role: "user",
        content: "Explain the structure of an unknown compound.",
      },
    ],
  });
  assert.match(unsupported.replyMarkdown, /verified solution/);
});
test("photo and typed captures normalize through the vault schema and skip duplicates", () => {
  const result = respond(
    { ...base, mode: "solve" },
    "1. Solve 4x + 2 = 18. [2M]\n2. Journalise the purchase of goods on credit.",
  );
  const first = saveCapture(
    { questions: [], batches: [], curriculum: 2 },
    result.detectedQuestion,
    true,
  );
  const both = saveCapture(first, result.moreQuestions[0], true);
  const saved = migrate(
    JSON.parse(require("../src/lib/storage").serializeVault(both)),
    true,
  );
  assert.equal(saved.questions[1].answer, "x = 4");
  assert.equal(saved.questions[1].grade, 9);
  assert.equal(saved.questions[0].subject, "Accountancy");
  assert.ok(saved.subjects.some((s) => s.name === "Accountancy"));
  assert.equal(saved.batches[0].kind, "image");
  assert.equal(
    saveCapture(saved, respond(base).detectedQuestion, false),
    saved,
  );
});
test("the solver checks chemistry and never treats a pasted key as verification", () => {
  const reaction = respond({
    ...base,
    mode: "solve",
    messages: [{ role: "user", content: "Balance H₂ + O₂ → H₂O" }],
  });
  assert.match(reaction.replyMarkdown, /\\rightarrow/);
  assert.match(reaction.detectedQuestion.modelAnswer, /2\\mathrm/);
  const spoof = respond({
    ...base,
    mode: "solve",
    messages: [{ role: "user", content: "Solve 4x + 2 = 18 Answer: 123" }],
  });
  assert.equal(spoof.detectedQuestion.modelAnswer, "x = 4");
});
test("the revision starter reflects the current review queue", () => {
  const q = {
    subject: "Physics",
    chapter: "Light",
    grade: 10,
    topic: "Lenses",
    marks: 2,
  };
  const attempt = {
    questions: [q, q],
    scores: [1, 0],
    answers: {},
    mastered: [0],
  };
  const weak = weakChapters({ attempts: [attempt] });
  assert.equal(weak[0].count, 1);
  const result = respond({
    ...base,
    studentContext: { ...studentContext, weakChapters: weak },
    messages: [
      {
        role: "user",
        content: "Give me exam revision tips for my weak chapters",
      },
    ],
  });
  assert.match(result.replyMarkdown, /Light.*1 to review/);
  assert.match(result.replyMarkdown, /Lenses/);
  assert.ok(!result.detectedQuestion);
});
test("actual WebP OCR returns a saveable worked question", async () => {
  const text = Buffer.from(
    '<svg width="1160" height="190" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><text x="60" y="115" font-size="65" font-family="Arial">Solve 4x + 2 = 18</text></svg>',
  );
  const imageBase64 = (
    await sharp(text).webp({ lossless: true }).toBuffer()
  ).toString("base64");
  const result = await (
    await post({
      mode: "solve",
      imageBase64,
      imageMimeType: "image/webp",
      messages: [],
    })
  ).json();
  assert.equal(
    result.detectedQuestion?.modelAnswer,
    "x = 4",
    JSON.stringify(result),
  );
});
test("coach enforces a finite warm-process budget", async () => {
  const responses = [];
  for (let i = 0; i < 26; i++) responses.push((await post()).status);
  assert.equal(responses.at(-1), 429);
});
