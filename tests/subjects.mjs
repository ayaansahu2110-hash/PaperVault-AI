import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  for (const width of [375, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: width === 375,
    });
    await p.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || /hydration failed/i.test(m.text()))
        errors.push(m.text().slice(0, 200));
    });
    await p.addInitScript((dark) => {
      localStorage.setItem("theme", dark ? "dark" : "light");
      if (!localStorage.getItem("papervault:v1"))
        localStorage.setItem(
          "papervault:v1",
          JSON.stringify({
            curriculum: 2,
            questions: [],
            batches: [],
            attempts: [],
          }),
        );
    }, width === 375);
    const go = (path) => p.goto(base + path);
    const btn = (name) =>
      p.getByRole("button", { name, exact: typeof name === "string" });
    const click = (name) => btn(name).click();
    const fit = async () =>
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("dialog[open]")].every(
              (el) => el.scrollWidth <= el.clientWidth + 1,
            ),
        ),
      );
    await go("/test");
    await click("Add Subject");
    await p.getByLabel("Search subjects").fill("fren");
    await click("French");
    await fit();
    await click("Create Custom Subject");
    await p.getByLabel("Subject Name").fill(" french ");
    await click("Create Subject");
    await p.getByText(/This subject already exists/).waitFor();
    await p.getByLabel("Subject Name").fill("Robotics & Coding");
    await click("Teal");
    await p.getByLabel(/Preferred reference books/).fill("Workshop Guide");
    await p.getByLabel(/Starter chapters/).fill("Sensors, Motors");
    await fit();
    await click("Create Subject");
    await btn(/Robotics & Coding/).waitFor();
    assert.equal(
      await btn(/Robotics & Coding/).getAttribute("aria-pressed"),
      "true",
    );
    await click("Continue");
    await p.getByLabel(/Custom chapter/).fill("Control systems");
    await click("Add chapter");
    await fit();
    await click("Continue");
    await click("Continue");
    assert.equal(
      await btn(/Board Paper Generator/).getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(
      await btn("Workshop Guide").getAttribute("aria-pressed"),
      "true",
    );
    await click(/Preview & Download/);
    await p.waitForSelector(".sheet");
    assert.match(
      await p.locator(".sheet h1").first().innerText(),
      /Robotics & Coding/,
    );
    await fit();
    await click("Start Interactive Test");
    await p.waitForSelector("#palette");
    await click("Submit Test");
    await click("Confirm");
    await p.waitForURL("**/results/*");
    await p.waitForSelector(".score-ring");
    await fit();
    await go("/vault");
    await click("Knowledge Map");
    await p
      .getByRole("button", { name: /Subject, Robotics & Coding/ })
      .waitFor();
    await fit();
    await go("/upload");
    await click(/English, Social Science/);
    await p.getByText("New subject folder created: Accountancy").waitFor();
    assert.equal(await p.getByLabel("Assign subject").count(), 3);
    await p
      .getByLabel("Assign subject")
      .first()
      .selectOption("Robotics & Coding");
    await fit();
    await go("/");
    await p
      .locator("main .tile")
      .filter({ hasText: "Robotics & Coding" })
      .click();
    await p.waitForSelector(".question");
    await fit();
    await click("Add Subject");
    await click("Rename Robotics & Coding");
    await p.getByLabel("New subject name").fill("Robotics Lab");
    await click("Rename");
    await click("Remove Robotics Lab");
    await p.getByText(/1 saved question/).waitFor();
    await click("Confirm removal");
    await click("Done");
    await go("/vault");
    await btn(/General/)
      .first()
      .waitFor();
    const saved = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("papervault:v1")),
    );
    assert.ok(saved.questions.some((q) => q.subject === "General"));
    assert.ok(
      saved.attempts[0].questions.every((q) => q.subject === "General"),
    );
    assert.ok(!saved.subjects.some((c) => c.name === "Robotics Lab"));
    await fit();
    await go("/test");
    await click(/^Hindi/);
    await click("Continue");
    await click("Continue");
    await click("Continue");
    await click(/Preview & Download/);
    await p.waitForSelector(".sheet");
    assert.match(await p.locator(".sheet").first().innerText(), /पुस्तकालय/);
    await fit();
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      width,
      "subject picker, builder, exam, upload, rename, move and Hindi preview passed",
    );
  }
} finally {
  await browser.close();
}
