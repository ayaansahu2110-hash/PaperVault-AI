import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const issues = [];
try {
  for (const width of [375, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 375 ? 812 : 900 },
    });
    await p.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
    p.setDefaultTimeout(20000);
    p.on("pageerror", (e) => issues.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || /hydration failed/i.test(m.text()))
        issues.push(m.text().slice(0, 128));
    });
    p.on("response", (r) => {
      if (r.status() >= 400) issues.push(r.url().slice(0, 90));
    });
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const go = async (path) => {
      await p.goto(base + path);
      await p.waitForSelector('[data-hydrated="true"]');
      await p.evaluate(() => document.fonts.ready);
    };
    const badge = async () =>
      p.evaluate(() => {
        if (document.querySelector("#nl-badge-frame")) return;
        const f = document.createElement("iframe");
        f.id = "nl-badge-frame";
        f.style.cssText =
          "position:fixed;bottom:0;right:0;width:197px;height:64px;z-index:2147483647";
        document.body.append(f);
      });
    const clearance = async (selector) => {
      const info = await p.evaluate((selector) => {
        const b = document
          .querySelector("#nl-badge-frame")
          .getBoundingClientRect();
        return [...document.querySelectorAll(selector)]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.bottom > b.top &&
              r.top < b.bottom &&
              r.right > b.left &&
              r.left < b.right
            );
          })
          .map((n) => n.innerText || n.title || n.tagName);
      }, selector);
      assert.deepEqual(info, [], selector + " overlaps badge");
    };
    const checkCaret = async (selector) => {
      const style = await p.locator(selector).evaluate((el) => {
        const css = getComputedStyle(el);
        return [
          css.appearance,
          css.whiteSpace,
          css.backgroundImage === "none" &&
            el.parentElement.querySelectorAll("svg.pointer-events-none")
              .length === 1,
          parseFloat(css.paddingRight) >= 32,
        ];
      });
      assert.deepEqual(style, ["none", "nowrap", true, true]);
    };
    await go("/upload");
    await badge();
    if (width === 375) {
      assert.ok(
        await p
          .locator("main")
          .evaluate(
            (el) => parseFloat(getComputedStyle(el).paddingBottom) >= 112,
          ),
      );
      await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
    }
    await btn("Auto-sort questions").evaluate((el) =>
      el.setAttribute("data-check-sort", "true"),
    );
    await clearance("[data-check-sort]");
    await go("/login");
    await btn("Continue as Guest / Judge Demo").click();
    await p.waitForURL(base + "/");
    await p.locator("header .account-btn").click();
    await p.getByRole("dialog", { name: "Student account" }).waitFor();
    await btn("Continue as Guest / Judge Demo").click();
    await btn("Start Blank Workspace").click();
    await p.getByText("0 questions", { exact: true }).first().waitFor();
    await p.reload();
    await btn("Restore Demo Student History").click();
    await p.waitForSelector(".heat");
    await btn("Return to My Workspace").click();
    await btn("Load Demo Student History").waitFor();
    await go("/vault");
    await badge();
    await checkCaret('select[aria-label="Question type"]');
    assert.equal(
      await p
        .locator(".library")
        .evaluate(
          (el) =>
            el.getBoundingClientRect().right <= innerWidth &&
            document.documentElement.scrollWidth <= innerWidth,
        ),
      true,
    );
    assert.equal(
      await p.locator('input[accept=".json,application/json"]').count(),
      1,
    );
    const getColors = () =>
      p.evaluate(() =>
        [
          ".tree .chosen",
          ".tree .review-folder",
          ".tree .chosen small",
          '.tree button[aria-label="Toggle Mathematics"] + button',
          "header .engine",
        ].map((s) => {
          const c = getComputedStyle(document.querySelector(s));
          return [c.color, c.backgroundColor, c.borderColor];
        }),
      );
    // The server provider probe can finish after the workspace hydrates.
    if (process.env.EXPECT_AI_STATUS)
      await btn(process.env.EXPECT_AI_STATUS).waitFor();
    const light = await getColors();
    await p.click(".theme");
    await p.waitForSelector("html.dark");
    const dark = await getColors();
    light.forEach((a, i) => {
      assert.notEqual(a[0], dark[i][0]);
      assert.notEqual(a[1], dark[i][1]);
    });
    await p.click(".theme");
    await p.waitForSelector("html.light");
    assert.deepEqual(await getColors(), light);
    assert.equal(
      await p
        .locator(".math-formula:not(.math-block)")
        .evaluateAll(
          (nodes) =>
            nodes.filter((e) => getComputedStyle(e).overflowX === "auto")
              .length,
        ),
      0,
    );
    await p
      .locator(".question")
      .last()
      .evaluate((el) => el.scrollIntoView({ block: "end" }));
    await clearance(".question button");
    await btn("Knowledge Map").click();
    const node = p
      .getByRole("button", { name: /^Subject, Mathematics/ })
      .first();
    await node.focus();
    await p.keyboard.press("Enter");
    await p.waitForSelector(".inspector[open]");
    await p.keyboard.press("Escape");
    await go("/");
    await badge();
    await btn("Start 60-Sec Judge Tour").click();
    for (let i = 1; i <= 6; i++) {
      await p
        .locator(".judge-tour")
        .getByText(i + " / 6", { exact: true })
        .waitFor();
      await p.waitForSelector(".tour-actions .btn:enabled");
      await clearance(".tour-actions button");
      if (i === 4) {
        await btn("Preview board paper").click();
        await p.waitForSelector(".sheet");
        await checkCaret(".paper-fields select");
        const heights = await p
          .locator(".paper-fields :is(input,select)")
          .evaluateAll((es) => es.map((e) => e.offsetHeight));
        assert.deepEqual([...new Set(heights)], [44]);
        await p
          .locator(".screen-tools label")
          .last()
          .evaluate((el) => el.scrollIntoView({ block: "end" }));
        await clearance(".screen-tools label");
        await p.emulateMedia({ media: "print" });
        assert.equal(await p.locator("#nl-badge-frame").isVisible(), false);
        await p.emulateMedia({ media: "screen" });
      }
      await p.locator(".tour-actions .btn").click();
    }
    await p.waitForSelector(".judge-tour", { state: "detached" });
    console.log(
      width,
      "themes, workspace isolation, keyboard access, badge and six tour stops passed",
    );
    await p.close();
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
