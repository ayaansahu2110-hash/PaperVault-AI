const { test } = require("node:test");
const assert = require("node:assert/strict");
const { slidingWindow } = require("../src/lib/rateLimit.ts");
const { GET } = require("../src/app/api/ai-status/route.ts");
const { POST: ingest } = require("../src/app/api/ingest/route.ts");
const { POST: generate } = require("../src/app/api/generate-paper/route.ts");
const { POST: grade } = require("../src/app/api/grade/route.ts");
test("limiter expires individual hits at the window boundary and caps memory", () => {
  const allow = slidingWindow(2, 3600000, 2);
  assert.ok(allow("a", 0) && allow("a", 500) && allow("b", 600));
  assert.ok(
    !allow("a", 3599999) && allow("a", 3600000) && !allow("a", 3600001),
  );
  assert.ok(!allow("c", 3600002) && allow("c", 7200000));
});
test("the student engine ignores server and session credentials on every route", async (t) => {
  const original = process.env;
  process.env = {
    ...original,
    GEMINI_API_KEY: crypto.randomUUID(),
    OPENAI_API_KEY: crypto.randomUUID(),
  };
  t.after(() => {
    process.env = original;
  });
  const sent = t.mock.method(globalThis, "fetch", async () => {
    throw Error("Unexpected outbound call");
  });
  const key = crypto.randomUUID();
  const request = (body) =>
    new Request("http://localhost/", {
      method: "POST",
      headers: { "x-ai-key": key, "x-ai-provider": "OpenAI" },
      body: JSON.stringify(body),
    });
  assert.deepEqual(await GET().json(), {
    serverAiEnabled: false,
    provider: "offline",
    model: "Smart Offline Engine",
  });
  for (const [handler, body, mode] of [
    [ingest, { text: "State Ohm's law." }, "Local"],
    [
      generate,
      {
        slots: [
          {
            subject: "Mathematics",
            grade: 10,
            chapter: "Quadratic Equations",
            marks: 3,
            difficulty: "Hard",
          },
        ],
      },
      "local practice questions",
    ],
    [
      grade,
      {
        items: [
          {
            question: "Find x",
            model: "x=2",
            response: "2",
            marks: 1,
            rubric: ["one mark"],
          },
        ],
      },
      "Offline",
    ],
  ]) {
    const response = await handler(request(body));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.mode, mode);
    assert.ok(!JSON.stringify(result).includes(key));
  }
  assert.equal(sent.mock.callCount(), 0);
});
