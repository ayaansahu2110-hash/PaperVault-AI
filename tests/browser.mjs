import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});
const out = process.env.QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const errors = [];
let checks = 0;
async function inspectPdf(page) {
  await page.emulateMedia({ media: "print" });
  const print = await page.evaluate(() => {
    const sheet = document.querySelector(".sheet");
    return {
      chrome: [
        ...document.querySelectorAll(
          "header,aside,button,.judge-tour,.demo-bar,.screen-tools",
        ),
      ].filter((el) => el.getClientRects().length).length,
      ink: getComputedStyle(sheet).color,
      paper: getComputedStyle(sheet).backgroundColor,
      key: getComputedStyle(document.querySelector(".key-sheet")).breakBefore,
      avoid: [...document.querySelectorAll(".print-item")].every(
        (el) => getComputedStyle(el).breakInside === "avoid",
      ),
      math: !!sheet.querySelector(".katex"),
      or: sheet.innerText.includes("— OR —"),
    };
  });
  assert.deepEqual(print, {
    chrome: 0,
    ink: "rgb(0, 0, 0)",
    paper: "rgb(255, 255, 255)",
    key: "page",
    avoid: true,
    math: true,
    or: true,
  });
  const bytes = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    ...(out ? { path: out + "/teacher.pdf" } : {}),
  });
  const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
  let end = 0,
    key = 0;
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    assert.ok(Math.abs(p.view[2] - 595) < 2 && Math.abs(p.view[3] - 842) < 2);
    const items = (await p.getTextContent()).items.filter((x) => x.str?.trim());
    const text = items.map((x) => x.str).join(" ");
    if (text.includes("End of question paper")) end = i;
    if (text.includes("Answer Key")) key = i;
    assert.doesNotMatch(
      text,
      /Judge tour|Start Interactive Test|Smart Offline Engine/i,
    );
    assert.ok(
      items.every(
        (x) =>
          x.transform[4] >= 0 &&
          x.transform[4] + x.width <= p.view[2] + 1 &&
          x.transform[5] >= 0 &&
          x.transform[5] <= p.view[3],
      ),
      "text outside A4 on page " + i,
    );
  }
  assert.ok(end > 0 && key === end + 1);
  console.log("A4 print verified. Last question page", end, "key starts", key);
  await doc.destroy();
  await page.emulateMedia({ media: "screen" });
}
try {
  const p = await browser.newPage();
  await p.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
  p.setDefaultTimeout(16000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || /hydration failed/i.test(m.text()))
      errors.push(m.text().slice(0, 150));
  });
  p.on("dialog", async (d) => {
    errors.push(d.type());
    await d.dismiss();
  });
  const click = (label) => p.getByText(label, { exact: true }).first().click();
  const go = async (path) => {
    await p.goto(base + path);
    await p.waitForSelector("main h1");
    await p.evaluate(() => document.fonts.ready);
  };
  const step = async (name) => {
    await p.waitForSelector('[data-spot="' + name + '"]');
    await p.waitForSelector('[data-tour="' + name + '"]');
  };
  const next = async (name) => {
    await p.locator(".tour-actions .btn").click();
    await step(name);
  };
  await p.setViewportSize({ width: 375, height: 812 });
  await go("/");
  await p.waitForSelector(".tour-start:enabled");
  assert.equal(
    await p.evaluate(() => document.body.scrollWidth - innerWidth),
    0,
  );
  await click("Start 60-Sec Judge Tour");
  await step("profile");
  await p.keyboard.press("Escape");
  await p.waitForSelector(".judge-tour", { state: "detached" });
  await p.waitForSelector(".heat");
  const id = await p.evaluate(() => {
    const vault = JSON.parse(localStorage.getItem("papervault:v1"));
    // A wide inline expression stresses screen overflow. A short display formula exercises printing.
    vault.questions.find((q) => q.id === "math-1").prompt =
      "For what real values of $k$ does $$x^2+kx+9=0$$ have equal roots?";
    vault.questions.find((q) => q.grade === 12).prompt =
      "Calculate $" + "a+".repeat(90) + "b$ and $$\\frac{1}{2}$$.";
    localStorage.setItem("papervault:v1", JSON.stringify(vault));
    return vault.attempts[0].id;
  });
  for (const width of [375, 768, 1440]) {
    await p.setViewportSize({ width, height: width === 375 ? 812 : 960 });
    for (const theme of ["light", "dark"]) {
      const prefix = width + "-" + theme;
      await go("/");
      if (
        (await p.evaluate(() =>
          document.documentElement.classList.contains("dark"),
        )) !==
        (theme === "dark")
      )
        await p.click(".theme");
      await p.waitForSelector("html." + theme);
      const check = async (name) => {
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(240);
        const measurements = await p.evaluate(() => {
          const main = document.querySelector("main"),
            tour = document.querySelector(".judge-tour");
          return {
            body: document.documentElement.scrollWidth - innerWidth,
            main: main.scrollWidth - main.clientWidth,
            overlap: tour
              ? Math.max(
                  0,
                  main.getBoundingClientRect().bottom -
                    tour.getBoundingClientRect().top,
                )
              : 0,
          };
        });
        if (out)
          await p.screenshot({
            path: out + "/" + prefix + "-" + name + ".png",
            animations: "disabled",
          });
        assert.deepEqual(
          measurements,
          { body: 0, main: 0, overlap: 0 },
          prefix + " " + name + " " + JSON.stringify(measurements),
        );
        checks++;
      };
      await p.waitForSelector(".heat");
      await check("dashboard");
      await go("/upload");
      await check("upload");
      await go("/vault");
      await p.waitForSelector(".question .katex");
      assert.ok(
        await p
          .locator(".question .math-formula")
          .evaluateAll((nodes) =>
            nodes.some((e) => e.offsetWidth > 0 && e.querySelector(".katex")),
          ),
      );
      await check("vault");
      await go("/test");
      await check("builder");
      await go("/results/" + id);
      await p.waitForSelector(".report-summary");
      await check("results");
      await go("/evaluation");
      await check("evaluation");
      await click("Run Live Parser Benchmark");
      await p.waitForSelector(".lab-time");
      assert.match(await p.locator(".lab-time").innerText(), /ms \/ input/);
      assert.equal(
        await p.locator(".lab-status").filter({ hasText: "Pass" }).count(),
        11,
      );
      await p.locator(".lab-cases summary").nth(3).click();
      await p
        .locator("#benchmark")
        .evaluate((el) => el.scrollIntoView({ block: "start" }));
      await check("scores");
      if (width === 375 && theme === "light") {
        await p.click('[aria-label="Open menu"]');
        await p.getByRole("link", { name: "Impact & Eval" }).click();
        await p.waitForSelector("aside.open", { state: "detached" });
        await click("Record a pilot session");
        await p.locator("[name=seconds]").fill("60");
        await p.locator("[name=rating]").selectOption("4");
        await click("Save observation");
        await p.reload();
        await click("Remove session 1");
        await p.getByText("0 / 5", { exact: true }).waitFor();
        await p.locator(".lab-flow button").first().click();
        await p.getByText(/Start with a worksheet PDF/).waitFor();
      }
      await go("/");
      await click("Start 60-Sec Judge Tour");
      await step("profile");
      await check("tour");
      await next("input");
      await check("capture");
      await next("review");
      await check("mistakes");
      await p.locator(".tour-actions").getByText("Back").click();
      await step("input");
      await next("review");
      await next("blueprint");
      await check("blueprint");
      await p.getByText(/Internal choice · OR/).click();
      await click("Preview board paper");
      await p.waitForSelector(".key-sheet");
      await check("preview");
      if (width === 1440 && theme === "dark") await inspectPdf(p);
      await click("Student Exam Mode");
      assert.equal(await p.locator(".key-sheet").count(), 0);
      await next("graph");
      await check("graph");
      await next("benchmark");
      await check("lab");
      await click("Finish");
      await p.waitForSelector(".judge-tour", { state: "detached" });
      console.log(prefix, "passed");
    }
  }
  await go("/");
  await click("Start 60-Sec Judge Tour");
  await step("profile");
  await p.locator(".tour-actions").getByText("Skip").click();
  await p.waitForSelector(".judge-tour", { state: "detached" });
  assert.deepEqual(errors, []);
  console.log(checks, "layout checks passed with no browser errors or dialogs");
} finally {
  await browser.close();
}
