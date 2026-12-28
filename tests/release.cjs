// Run with node --import tsx tests/release.cjs against the local production build.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const {
  seedData,
  referenceBank,
  demoMathItems,
} = require("../src/lib/seedData");
const { makePaper, start } = require("../src/lib/paper");
const { solution } = require("../src/lib/grading");
const base = "http://localhost:3000";

async function audit(browser, width) {
  const desktop = width === 1440;
  const page = await browser.newPage({
    viewport: { width, height: desktop ? 900 : 812 },
    deviceScaleFactor: desktop ? 1.5 : 1,
    hasTouch: !desktop,
  });
  page.setDefaultTimeout(20000);
  await page.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /hydrat/i.test(m.text()))
      issues.push(m.text().slice(0, 120));
  });
  page.on("response", (r) => {
    if (r.status() >= 400) issues.push(new URL(r.url()).pathname);
  });
  page.on("requestfailed", (r) => {
    if (r.url().includes("/api/")) issues.push(new URL(r.url()).pathname);
  });
  const go = async (path) => {
    await page.goto(base + path);
    await page.waitForSelector('[data-hydrated="true"]');
  };
  const btn = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const click = (name) => btn(name).click();
  const fit = async () =>
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      0,
      page.url().slice(0, 55),
    );
  const themes = async () => {
    for (const theme of ["dark", "light"]) {
      await page.click(".theme");
      await page.waitForSelector("html." + theme);
      await fit();
    }
  };
  const shot = async (name, anchor, offset = 100) => {
    await fit();
    if (!desktop || !process.env.CAPTURE_RELEASE) return;
    await page.evaluate(() => document.fonts.ready);
    if (anchor)
      await page
        .locator(anchor)
        .first()
        .evaluate(
          (el, n) =>
            window.scrollBy({
              top: el.getBoundingClientRect().top - n,
              behavior: "instant",
            }),
          offset,
        );
    await page.waitForTimeout(450);
    await page.screenshot({
      path: "docs/screenshots/" + name + ".png",
      animations: "disabled",
    });
  };
  await go("/");
  await click("Load Demo Student History");
  await page.waitForSelector(".heat");
  await themes();
  await shot("dashboard-judge", ".tile", 172);
  const id = await page.evaluate(
    () => JSON.parse(localStorage.getItem("papervault:v1")).attempts[0].id,
  );
  await go("/results/" + id);
  await page.waitForSelector(".score-ring");
  await themes();
  await shot("knowledge-map", 'svg[aria-label="Concept dependencies"]', 240);
  await go("/evaluation");
  await themes();
  await click("Run Live Parser Benchmark");
  await page.waitForSelector(".lab-time");
  assert.equal(
    (await page.locator(".lab-metrics").innerText()).match(/100%/g)?.length,
    5,
  );
  await shot("evaluation", "#benchmark");
  await go("/upload");
  await themes();
  await click(/Messy WhatsApp/);
  await page.getByText("Before → After").first().waitFor();
  await shot("auto-sort", "main .border-t.pt-4", 410);
  await go("/vault");
  await themes();
  for (const grade of [8, 9, 10, 11, 12]) {
    await page.getByLabel("Class", { exact: true }).selectOption(String(grade));
    await page.waitForSelector(".question");
  }
  await click("Reset filters");
  for (const type of [
    "MCQ",
    "Short",
    "Long",
    "Case-Study",
    "Assertion-Reason",
  ]) {
    await page.getByLabel("Question type", { exact: true }).selectOption(type);
    await page.waitForSelector(".question");
  }
  await page.locator(".question summary").first().click();
  await click("Hint 1: Concept Nudge");
  await click("Hint 2: Formula / Trap Clue");
  await shot("coach", ".question", 245);
  await click("Add Subject");
  for (const name of ["English", "Hindi", "Social Science", "Accountancy"]) {
    const option = page
      .getByRole("dialog")
      .getByRole("button", { name, exact: true });
    if ((await option.getAttribute("aria-pressed")) === "true")
      await option.click();
    await option.click();
    assert.equal(await option.getAttribute("aria-pressed"), "true");
  }
  await click("Create Custom Subject");
  await page.getByLabel("Subject Name").fill("French");
  await click("Teal");
  await page.getByLabel(/Preferred reference books/).fill("Bonjour");
  await click("Create Subject");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await go("/upload");
  await click("Type / Paste Text");
  await page
    .getByLabel("Raw questions")
    .fill("French: Conjuguez le verbe être au présent.");
  await click("Auto-sort questions");
  await page.getByText("1 question saved", { exact: true }).waitFor();
  assert.equal(
    await page.getByLabel("Assign subject").first().inputValue(),
    "French",
  );
  await go("/test");
  await themes();
  await click("12");
  await click(/^Accountancy/);
  for (let i = 0; i < 3; i++) await click("Continue");
  assert.equal(
    await btn(/Board Paper Generator/).getAttribute("aria-pressed"),
    "true",
  );
  await click("TS Grewal");
  await click(/Preview & Download/);
  await page.waitForSelector(".sheet");
  assert.match(await page.locator(".sheet").first().innerText(), /TS Grewal/);
  await fit();
  await go("/test");
  await click("Continue");
  await click("Continue");
  await click(/HOTS/);
  await click("Continue");
  await click(/Board Paper Generator/);
  await click(/Strict PYQ Focus/);
  await page.getByLabel("Year range").selectOption("5");
  await click("RD Sharma");
  await click("NCERT Exemplar");
  await shot("builder-judge", ".style-panel", 105);
  await click(/Preview & Download/);
  await page.waitForSelector(".sheet");
  await page.waitForFunction(() => window.scrollY < 5);
  await page.getByLabel("School Name").fill("Horizon Public School");
  await page.getByLabel("Internal Choice (OR)").check();
  await page.getByText("— OR —").first().waitFor();
  await page.waitForSelector(".sheet .katex");
  const paper = await page.locator(".sheet").first().innerText();
  assert.match(paper, /2022–2026/);
  assert.match(paper, /RD Sharma/);
  assert.match(paper, /NCERT Exemplar/);
  await shot("paper-preview", ".sheet", 88);
  await click("Copy Shareable Paper Code");
  const shared = page.locator(".screen-tools input[readonly]");
  const link = await shared.inputValue();
  const other = await browser.newPage({ viewport: page.viewportSize() });
  await other.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
  await other.goto(link);
  await other.waitForSelector(".sheet");
  assert.deepEqual(
    await other.locator(".sheet:not(.key-sheet) .print-item").allInnerTexts(),
    await page.locator(".sheet:not(.key-sheet) .print-item").allInnerTexts(),
  );
  await other.close();
  await page.evaluate(() => localStorage.clear());
  const bank = referenceBank().questions;
  const objective = bank
    .filter((q) => q.options?.includes(solution(q)))
    .slice(0, 3);
  assert.equal(objective.length, 3);
  const questions = [
    ...objective,
    ...["math-4", "math-2"].map((id) => bank.find((q) => q.id === id)),
    {
      ...demoMathItems()[1],
      id: "ap-check",
      prompt:
        "Find the ninth term of 7, 11, 15, … and assess a reported value of 36.",
      answer: "39. The proposed result is 3 too low.",
    },
  ];
  const active = start(makePaper("Diagnostic", questions, "Practice"));
  await page.evaluate(
    (data) => localStorage.setItem("papervault:v1", JSON.stringify(data)),
    { ...seedData(), active },
  );
  await go("/test/run");
  await page.waitForSelector("#palette");
  await fit();
  for (const [i, q] of questions.entries()) {
    await click("Question " + (i + 1));
    if (i < 3) {
      const n = q.options.findIndex((o) => (o === solution(q)) === (i === 0));
      await page.getByRole("radio").nth(n).check();
    } else {
      await page
        .getByLabel("Your answer")
        .fill(["20", "w = 12 m and length = 15 m", "39, 3 too low"][i - 3]);
    }
  }
  await click("Submit Test");
  if (await btn("Confirm").isVisible()) await click("Confirm");
  await page.waitForURL("**/results/*");
  await page.waitForSelector(".score-ring");
  const scores = await page.evaluate(
    () => JSON.parse(localStorage.getItem("papervault:v1")).attempts[0].scores,
  );
  assert.deepEqual(scores, [objective[0].marks, 0, 0, 2, 3, 5]);
  assert.deepEqual(issues, []);
  console.log(
    width,
    "themes, filters, French, Accountancy, HOTS and mixed grading passed",
    scores,
  );
  await page.close();
}
(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  try {
    for (const width of [1440, 375]) await audit(browser, width);
  } finally {
    await browser.close();
  }
})();
