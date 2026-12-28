import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import sharp from "sharp";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { seedData } = require("../src/lib/seedData.ts");
const { start, makePaper } = require("../src/lib/paper.ts");
const { withDemoHistory } = require("../src/lib/storage.ts");
const vault = withDemoHistory(seedData());
const exam = start(makePaper("Exam", [vault.questions[0]], "Test"));
const base = process.env.TEST_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
const errors = [];
const photo = await sharp(
  Buffer.from(
    '<svg width="1100" height="190" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><text x="60" y="115" font-size="65" font-family="Arial">Solve 5x + 2 = 47</text></svg>',
  ),
)
  .png()
  .toBuffer();
try {
  for (const width of [375, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 375 ? 812 : 900 },
    });
    await p.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || /hydration failed/i.test(m.text()))
        errors.push(m.text().slice(0, 120));
    });
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => btn(name).click();
    const panel = p.getByRole("dialog", { name: "PaperVault Study Coach" });
    const go = async (path) => {
      await p.goto(base + path);
      await p.waitForSelector('[data-hydrated="true"]');
    };
    await go("/");
    await p.evaluate((v) => {
      localStorage.setItem("papervault:v1", JSON.stringify(v));
    }, vault);
    await go("/upload");
    if (width === 375) await p.click(".theme");
    await p.evaluate(() => {
      const f = document.createElement("iframe");
      f.id = "nl-badge-frame";
      f.style.cssText =
        "position:fixed;bottom:0;right:0;width:197px;height:64px;z-index:2147483647";
      document.body.append(f);
    });
    await click("Ask Coach");
    await panel.waitFor();
    const fit = () =>
      panel.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= innerWidth &&
          el.querySelector(".coach-thread").scrollWidth <=
            el.querySelector(".coach-thread").clientWidth,
      );
    assert.ok(await fit());
    if (process.env.COACH_SHOTS)
      await p.screenshot({ path: ".test-build/coach-" + width + ".png" });
    await click("Give me exam revision tips for my weak chapters");
    await panel.getByText(/Your next revision/).waitFor();
    await click("Clear Chat");
    await click("Explain a tough formula with a memory trick");
    await panel.locator(".katex").first().waitFor();
    await click("Clear Chat");
    const editor = panel.getByLabel("Ask a study question");
    await editor.fill("Solve 4x + 2 = 18");
    await click("Send message");
    await btn("Show worked solution").waitFor();
    assert.doesNotMatch(await panel.innerText(), /Final answer/);
    await click("Show worked solution");
    await panel
      .getByText(/Final answer/)
      .first()
      .waitFor();
    assert.ok(await fit());
    await btn("Add to My Vault").first().click();
    await panel
      .getByText(/Saved to Mathematics/)
      .first()
      .waitFor();
    assert.equal(await btn("Add to My Vault").count(), 0);
    await panel.getByRole("link", { name: "View in Vault" }).first().click();
    await p.waitForURL("**/vault?batch=*");
    await p.reload();
    await click("Ask Coach");
    await panel
      .getByText(/Saved to Mathematics/)
      .first()
      .waitFor();
    await click("Clear Chat");
    const file = { name: "equation.png", mimeType: "image/png", buffer: photo };
    await panel.locator("input[type=file]").setInputFiles(file);
    await click("Remove photo");
    await panel.evaluate(
      (el, { data, paste }) => {
        const dt = new DataTransfer();
        dt.items.add(
          new File(
            [Uint8Array.from(atob(data), (c) => c.charCodeAt(0))],
            "screenshot.png",
            { type: "image/png" },
          ),
        );
        el.dispatchEvent(
          paste
            ? new ClipboardEvent("paste", { clipboardData: dt, bubbles: true })
            : new DragEvent("drop", { dataTransfer: dt, bubbles: true }),
        );
      },
      { data: photo.toString("base64"), paste: width === 375 },
    );
    await panel.getByRole("img", { name: "Question photo preview" }).waitFor();
    await click("Step-by-Step Solver");
    await click("Send message");
    await panel
      .getByText(/Final answer/)
      .first()
      .waitFor({ timeout: 50000 });
    await click("Add to My Vault");
    await panel.getByText(/Saved to Mathematics/).waitFor();
    assert.ok(await fit());
    const saved = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("papervault:v1")),
    );
    assert.equal(saved.questions[0].answer, "x = 9");
    assert.equal(saved.questions.length, vault.questions.length + 2);
    assert.ok(
      !(await p.evaluate(() =>
        JSON.stringify(sessionStorage).includes("data:image"),
      )),
    );
    await p.emulateMedia({ media: "print" });
    assert.equal(await p.locator(".coach-panel").isVisible(), false);
    await p.emulateMedia({ media: "screen" });
    await click("Clear Chat");
    await p.keyboard.press("Escape");
    await p.evaluate((active) => {
      const key = "papervault:v1";
      const state = JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify({ ...state, active }));
    }, exam);
    await go("/test/run");
    await p.getByText("Study Coach paused during timed exam").waitFor();
    assert.equal(await btn("Ask Coach").count(), 0);
    await go("/");
    await btn("Ask Coach").waitFor();
    console.log(
      width,
      "coach, personalized revision, mode switch, photo, duplicate, persistence and exam lock passed",
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
