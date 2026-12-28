import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  for (const width of [375, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: width === 375,
    });
    await page.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" || /hydration failed/i.test(m.text()))
        errors.push(m.text().slice(0, 180));
    });
    await page.addInitScript((w) => {
      Object.defineProperty(navigator, "clipboard", { value: undefined });
      localStorage.setItem("theme", w === 375 ? "dark" : "light");
    }, width);
    const button = (name) => page.getByRole("button", { name });
    const click = (name) => button(name).click();
    const fit = async () =>
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    const builder = async () => {
      await page.goto(base + "/test");
      await click("Continue");
      await click("Continue");
      await click(/Olympiad/);
      await fit();
      await click("Continue");
    };
    await builder();
    await click(/My Saved Vault Only/);
    assert.equal(await page.locator(".style-panel").count(), 0);
    await click(/Board Paper Generator/);
    await click(/Strict PYQ Focus/);
    await page.getByLabel("Year range").selectOption("5");
    await page.getByLabel("Board Main Papers").uncheck();
    await page.getByLabel(/Official Sample/).uncheck();
    assert.ok(await button(/Preview & Download/).isDisabled());
    await page.getByLabel(/Official Sample/).check();
    await click("RD Sharma");
    await click("NCERT Exemplar");
    assert.ok(await button("RS Aggarwal").isDisabled());
    const custom = page.getByLabel(/Custom Book/);
    await custom.fill("Allen Module");
    await custom.blur();
    await click(/Heavy Focus/);
    await fit();
    const sent = page.waitForRequest((r) =>
      r.url().endsWith("/api/generate-paper"),
    );
    await click(/Preview & Download/);
    const request = (await sent).postDataJSON();
    assert.equal(request.difficultyTier, "Challenge");
    assert.equal(request.source, "ai");
    assert.equal(request.pyqConfig.yearRange, 5);
    assert.equal(request.bookPreferences.customBook, "Allen Module");
    await page.waitForSelector(".sheet");
    const tags = page.locator(".sheet:not(.key-sheet) .source-tags");
    assert.equal(await tags.count(), 0);
    await page.getByLabel("Show Source/PYQ Tags on Paper").check();
    assert.equal(await tags.count(), 9);
    assert.ok((await tags.allInnerTexts()).every((t) => t.includes("SQP")));
    assert.equal(
      (await tags.allInnerTexts()).filter((t) =>
        /Allen|Sharma|Exemplar/.test(t),
      ).length,
      7,
    );
    await fit();
    await click("Copy Shareable Paper Code");
    const link = await page
      .locator(".screen-tools input[readonly]")
      .inputValue();
    await page.goto(link);
    await page.waitForSelector(".sheet");
    assert.match(
      await page.locator(".sheet .style-summary").first().innerText(),
      /2022–2026.*RD Sharma.*Allen Module/,
    );
    await click("Start Interactive Test");
    await page.waitForSelector("#palette");
    const active = await page.evaluate(
      () => JSON.parse(localStorage.getItem("papervault:v1")).active,
    );
    assert.equal(active.style.source, "ai");
    assert.ok(
      active.questions.every(
        (q) => q.pyqTag && q.difficultyTier === "Challenge",
      ),
    );
    await fit();
    await click("Submit Test");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm" })
      .click();
    await page.waitForURL("**/results/*");
    await page.locator("main .source-tags").first().waitFor();
    assert.ok((await page.locator("main .source-tags").count()) >= 9);
    await fit();
    await page.goto(base + "/vault?review=1");
    await page.waitForSelector(".review-response");
    assert.equal(await page.locator(".question .source-tags").count(), 9);
    await fit();
    await builder();
    assert.equal(
      await button("RD Sharma").getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(
      await button("NCERT Exemplar").getAttribute("aria-pressed"),
      "true",
    );
    assert.equal(await custom.inputValue(), "Allen Module");
    assert.deepEqual(errors, []);
    console.log(
      width,
      "source switching, validation, strict SQP, tag visibility, favorites, share, runner, results and review passed",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
