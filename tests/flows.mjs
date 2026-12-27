// Run against a production server without AI keys. Every viewport gets fresh storage.
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
const errors = [];
async function exercise(width) {
  const p = await browser.newPage({
    viewport: { width, height: 850 },
    hasTouch: width === 375,
  });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || /hydration failed/i.test(m.text()))
      errors.push(m.text().slice(0, 180));
  });
  p.on("dialog", async (d) => {
    errors.push(d.type());
    await d.dismiss();
  });
  await p.addInitScript((mobile) => {
    localStorage.setItem("theme", mobile ? "light" : "dark");
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, "SpeechRecognition", {
      value: mobile
        ? undefined
        : class {
            start() {
              setTimeout(
                () =>
                  this.onresult({
                    results: [[{ transcript: "Define photosynthesis." }]],
                  }),
                50,
              );
            }
            stop() {
              this.onend();
            }
            abort() {}
          },
      configurable: true,
    });
  }, width === 375);
  // Legacy session keys must never travel with worksheets or exam requests.
  const provider = "OpenAI",
    marker = crypto.randomUUID(),
    routed = new Set();
  p.on("request", (r) => {
    if (!/\/api\/(ingest|generate-paper|grade)$/.test(r.url())) return;
    if (r.headers()["x-ai-key"] || r.headers()["x-ai-provider"])
      errors.push("Unexpected credentials");
    routed.add(new URL(r.url()).pathname);
  });
  const btn = (name) =>
    p.getByRole("button", { name, exact: typeof name === "string" });
  const click = (name) => btn(name).click();
  const go = async (path) => {
    await p.goto(base + path);
    await p.waitForSelector("main h1");
    await p.evaluate(() => document.fonts.ready);
  };
  const vault = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("papervault:v1")));
  const fit = async () => {
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      0,
      p.url().slice(0, 55),
    );
  };
  const sorted = async (count) => {
    await p
      .getByText(count + " question" + (count === 1 ? "" : "s") + " saved", {
        exact: true,
      })
      .waitFor();
    await p.getByText("Open in Vault", { exact: true }).waitFor();
    await fit();
  };
  await go("/upload");
  await p.evaluate(
    ({ key, provider }) =>
      sessionStorage.setItem(
        "papervault:ai",
        JSON.stringify({ key, provider }),
      ),
    { key: marker, provider },
  );
  await fit();
  await p.getByLabel("Worksheet", { exact: true }).setInputFiles({
    name: "wrong.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("x"),
  });
  await p.getByRole("alert").filter({ hasText: "Choose a PDF" }).waitFor();
  await click("Type / Paste Text");
  await click("Auto-sort questions");
  await p.getByText(/Paste at least one/).waitFor();
  await click("Voice Note");
  if (width === 375) {
    await p.getByText(/Speech recognition is unavailable/).waitFor();
    await p.getByLabel("Live transcript").fill("Define photosynthesis.");
  } else {
    await click("Start recording");
    await p.waitForFunction(
      () =>
        document.querySelector("textarea")?.value === "Define photosynthesis.",
    );
    await click("Stop recording");
  }
  await click("Auto-sort questions");
  await sorted(1);
  await click("Add more");
  await click("Type / Paste Text");
  await p
    .getByLabel("Raw questions")
    .fill("1. Solve x + 2 = 7.\n2. Define photosynthesis.");
  await click("Auto-sort questions");
  await sorted(1);
  await p
    .getByText(/Skipped \(Already in vault\)/)
    .first()
    .waitFor();
  await click("Add more");
  for (const [pack, subject] of [
    ["Messy WhatsApp Physics Worksheet", "Physics"],
    ["Chemistry Assertion-Reason Set", "Chemistry"],
    ["Maths Quadratic & AP Mix", "Mathematics"],
  ]) {
    await p.getByText(pack, { exact: false }).first().click();
    assert.ok(
      (await p.getByLabel("Raw questions").inputValue()).includes("Class 10"),
    );
    const added = subject === "Physics" ? 2 : 0;
    await sorted(added);
    assert.equal(await btn("Add copy anyway").count(), 3 - added);
    if (added) await p.getByText("Before → After").waitFor();
    const items = (await vault()).questions.slice(0, added);
    assert.ok(
      items.every(
        (q) =>
          q.subject === subject &&
          q.answer &&
          q.socraticHints.length === 2 &&
          q.markingRubric.length &&
          q.prerequisiteConcepts.length,
      ),
    );
    await click("Add more");
  }
  await click("Auto-sort questions");
  await sorted(0);
  assert.equal(await p.getByText(/Skipped \(Already in vault\)/).count(), 3);
  const baseline = await vault();
  assert.equal(baseline.questions.length, 38 + 4);
  await btn("Add copy anyway").first().click();
  await sorted(1);
  const length = (await vault()).questions.length;
  assert.equal(length, baseline.questions.length + 1);
  await p.getByText("Open in Vault", { exact: true }).click();
  await p.waitForSelector(".question");
  assert.equal(await p.locator(".question").count(), 1);
  await p.locator(".tree").getByText("Quadratic Equations").first().click();
  await p.getByLabel("Search questions", { exact: true }).fill("zzzz");
  for (const [label, value] of [
    ["Class", "9"],
    ["Difficulty", "Easy"],
    ["Question type", "Case-Study"],
    ["Source", "Generated"],
  ])
    await p
      .getByRole("combobox", { name: label, exact: true })
      .selectOption(value);
  await click("Reset filters");
  await p.waitForURL(base + "/vault");
  await p.waitForFunction(
    (n) => document.querySelectorAll(".question").length === n,
    length,
  );
  await p
    .getByLabel("Question type", { exact: true })
    .selectOption("Assertion-Reason");
  await p.locator(".question summary").first().click();
  for (const label of [
    "Hint 1: Concept Nudge",
    "Hint 2: Formula / Trap Clue",
    "Reveal Full Model Answer & Marking Rubric",
  ]) {
    assert.equal(await p.getByText("Model answer", { exact: true }).count(), 0);
    await click(label);
  }
  await p.getByText("Model answer", { exact: true }).waitFor();
  await fit();
  const downloaded = p.waitForEvent("download");
  await click("Export Vault (.json)");
  const backup = await (await downloaded).path();
  await click("Import Vault (.json)");
  const picker = p.getByLabel("Vault backup");
  await picker.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"questions":[]}'),
  });
  await p.getByText(/Invalid backup/).waitFor();
  await picker.setInputFiles({
    name: "truncated.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"questions":['),
  });
  await p.getByText(/Invalid backup/).waitFor();
  const snapshot = JSON.parse(await readFile(backup, "utf8"));
  await picker.setInputFiles({
    name: "empty-batches.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...snapshot, batches: [] })),
  });
  await click("Merge");
  await p
    .getByRole("status")
    .filter({ hasText: /Imported ·/ })
    .waitFor();
  assert.equal((await vault()).questions.length, length);
  console.log(width, "intake, filters, coach and backups passed");
  await go("/test");
  await click("Continue");
  await click("Clear all");
  await p.getByText(/Select at least one chapter/).waitFor();
  await click("Select all");
  await click("Continue");
  await click(/Quick 20M/);
  await click("Continue");
  await click("Preview & Download Board Paper (PDF)");
  await p.waitForSelector(".sheet");
  await p.getByLabel("School Name").fill("Example Academy");
  await p.getByLabel("Exam Title").fill("Term Exam");
  await p.locator(".sheet").first().getByText("Example Academy").waitFor();
  await p.getByLabel("Internal Choice (OR)").check();
  await p.locator(".sheet").first().getByText("— OR —").first().waitFor();
  await p.getByLabel(/Include Answer Key/).uncheck();
  assert.equal(await p.locator(".key-sheet").count(), 0);
  await fit();
  await click("Copy Shareable Paper Code");
  const link = await p.locator(".screen-tools input[readonly]").inputValue();
  assert.ok(link.startsWith(base + "/test?shared="));
  const before = await p.locator(".sheet .print-item").allInnerTexts();
  await p.goto(link);
  await p.waitForSelector(".sheet");
  assert.deepEqual(
    await p.locator(".sheet .print-item").allInnerTexts(),
    before,
  );
  await click("Start Interactive Test");
  await p.waitForURL("**/test/run");
  await p.waitForSelector("#palette");
  const active = (await vault()).active;
  assert.equal(active.questions.length, 9);
  assert.equal(new Set(active.questions.map((q) => q.questionType)).size, 5);
  const index = active.questions.findIndex((q) => q.questionType === "Short");
  await click("Question " + (index + 1));
  await click("Flag");
  await p.getByLabel("Your answer").fill("wrong answer");
  await p.reload();
  await p.waitForSelector("#palette");
  assert.equal(await p.getByLabel("Your answer").inputValue(), "wrong answer");
  await btn("Flagged").waitFor();
  await fit();
  const body = await p.locator("main").innerText();
  assert.doesNotMatch(body, /rubric|model answer|hint 1|self-check/i);
  assert.match(body, /\d+:\d{2}/);
  assert.ok(
    !(await p.locator(".build-layout h2").innerText()).includes(
      active.questions[index].answer,
    ) ||
      active.questions[index].prompt.includes(active.questions[index].answer),
  );
  await click("Submit Test");
  await p.getByRole("dialog", { name: /8 unanswered \/ 1 flagged/ }).waitFor();
  await click("Cancel");
  await click("Submit Test");
  await click("Confirm");
  await p.waitForURL("**/results/*");
  await p.waitForSelector("main h1");
  await fit();
  await go("/vault?review=1");
  await p.getByText("wrong answer", { exact: true }).waitFor();
  assert.equal(await p.locator(".review-response").count(), 9);
  await p.getByLabel("Mark Mastered").first().click();
  await p.waitForFunction(
    () => document.querySelectorAll(".review-response").length === 8,
  );
  await p.reload();
  await p.waitForSelector(".review-response");
  assert.equal(await p.locator(".review-response").count(), 8);
  await click("Reset filters");
  await p.waitForURL(base + "/vault");
  assert.deepEqual(routed, new Set(["/api/ingest", "/api/generate-paper"]));
  assert.equal(
    await p.evaluate(
      (key) => JSON.stringify(localStorage).includes(key),
      marker,
    ),
    false,
  );
  await go("/results");
  await fit();
  console.log(
    width,
    "builder, shared paper, exam, diagnostics and review passed",
  );
  await p.close();
}
async function media() {
  const p = await browser.newPage();
  await p.setContent(
    '<body style="font:32px Arial;padding:50px"><p>1. Define photosynthesis.</p><p>2. State Ohm’s law.</p></body>',
  );
  for (const [name, mimeType, buffer] of [
    ["sheet.pdf", "application/pdf", await p.pdf()],
    ["sheet.png", "image/png", await p.screenshot()],
  ]) {
    await p.goto(base + "/upload");
    await p
      .getByLabel("Worksheet", { exact: true })
      .setInputFiles({ name, mimeType, buffer });
    await p.getByText("Auto-sort questions").click();
    await p.getByText(/questions? saved/).waitFor({ timeout: 45000 });
    assert.equal(await p.locator("main .border-t.pt-4").count(), 2);
    if (name.endsWith("pdf")) await p.getByText("2 questions saved").waitFor();
    if (name.endsWith(".png"))
      await p
        .getByText(/Skipped \(Already in vault\)/)
        .first()
        .waitFor();
    console.log(name, "saved in a single submission");
  }
  await p.close();
}
try {
  await exercise(375);
  await exercise(1440);
  await media();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
