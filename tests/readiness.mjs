import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  const first = await browser.newPage({ javaScriptEnabled: false });
  await first.goto(base + "/");
  assert.match(await first.locator("main").innerText(), /40 questions/);
  await first.goto(base + "/vault");
  assert.equal(await first.locator("article.question").count(), 40);
  await first.close();
  const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
  const errors = [];
  await p.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/hydrat|react error/i.test(m.text())) errors.push(m.text());
  });
  p.on("request", (r) => {
    if (/greek|fonts\.googleapis|fonts\.gstatic/i.test(r.url()))
      errors.push(r.url());
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const missing = await p.goto(base + "/missing-readiness-check");
  assert.equal(missing.status(), 404);
  assert.match(await p.locator("header").innerText(), /Page not found/);
  await p.locator("main").getByRole("link", { name: "Impact & Eval" }).click();
  await btn("Run Live Parser Benchmark").click();
  await p.waitForSelector(".lab-time");
  const stats = await p.locator(".lab-metrics").innerText();
  assert.match(stats, /Marks\/Type Accuracy/);
  assert.equal(stats.match(/100%/g)?.length, 5);
  console.log(stats);
  await p.goto(base + "/");
  await btn("Load Demo Student History").click();
  for (const level of ["easy", "medium", "hard"])
    await p.waitForSelector(".heat." + level);
  assert.equal(await p.locator(".heat").count(), 8);
  const id = await p.evaluate(
    () => JSON.parse(localStorage.getItem("papervault:v1")).attempts[0].id,
  );
  await btn("Smart Offline Engine").click();
  const info = p.getByRole("dialog", { name: "Smart Offline Engine" });
  await info.getByText(/No student data/).waitFor();
  assert.equal(await info.locator("input").count(), 0);
  await btn("Got it").click();
  await p.goto(base + "/vault");
  await btn("Knowledge Map").click();
  await p
    .locator('svg[aria-label="Concept dependencies"] button')
    .first()
    .click();
  await p.locator(".inspector[open]").waitFor();
  await p.locator(".inspector").getByText("Close").click();
  await p.setViewportSize({ width: 375, height: 812 });
  await p.goto(base + "/results/" + id);
  await p.getByText(/Learning Independence Score/).waitFor();
  await p
    .locator('svg[aria-label="Concept dependencies"] button')
    .filter({ hasText: /^Electricity/ })
    .click();
  await p
    .locator(".inspector[open]")
    .getByText("Common misconceptions")
    .waitFor();
  await btn("Practice Targeted Questions").click();
  await p.waitForURL("**/test/run");
  await p.waitForSelector("#palette");
  assert.equal(await p.locator(".palette button").count(), 3);
  assert.deepEqual(errors, []);
  console.log(
    "SSR, 404, demo, student engine, benchmark, both maps and targeted retry passed.",
  );
} finally {
  await browser.close();
}
