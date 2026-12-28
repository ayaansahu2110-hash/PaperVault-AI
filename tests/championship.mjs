import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import sharp from "sharp";
const base = process.env.TEST_URL || "http://localhost:3000";
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const c = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      serviceWorkers: "block",
    });
    const p = await c.newPage(),
      dev = await c.newCDPSession(p);
    await dev.send("Network.enable");
    await dev.send("Network.setCacheDisabled", { cacheDisabled: true });
    await dev.send("Log.enable");
    await dev.send("Runtime.enable");
    const issues = [],
      assets = new Map(),
      bad = [];
    p.on("response", (r) => {
      const u = new URL(r.url());
      if (r.status() === 404 || r.status() >= 500)
        bad.push([u.pathname, r.status()]);
      if (u.origin === base && u.pathname.startsWith("/_next/static/")) {
        assets.set(u.pathname, [r.status(), r.headers()["content-type"]]);
        if (r.status() !== 200) bad.push([u.pathname, r.status()]);
      }
    });
    p.on("requestfailed", (r) => {
      if (new URL(r.url()).pathname.startsWith("/_next/static/"))
        bad.push([new URL(r.url()).pathname, r.failure()?.errorText]);
    });
    p.on("console", (m) => {
      if (
        m.type() === "error" ||
        (/hydrat/i.test(m.text()) && m.type() === "warning")
      )
        issues.push(m.text().slice(0, 100));
    });
    p.on("pageerror", (e) => issues.push(e.message.slice(0, 100)));
    p.setDefaultTimeout(16000);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => btn(name).click();
    const go = async (route) => {
      const r = await p.goto(base + route, { waitUntil: "domcontentloaded" });
      console.log(route, r.status());
      await p.waitForSelector('[data-hydrated="true"]');
      return r;
    };
    const vault = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("papervault:v1:demo")));

    const guest = await browser.newPage({
      viewport: { width: 375, height: 812 },
    });
    guest.on("pageerror", (e) => issues.push(e.message));
    guest.on("console", (m) => {
      if (m.type() === "error" || /hydration failed/i.test(m.text()))
        issues.push(m.text());
    });
    await guest.goto(base + "/");
    const welcome = guest.locator("dialog[open]");
    await welcome.locator("input[name=name]").fill("Maya");
    await welcome.locator("select[name=grade]").selectOption("9");
    await welcome.locator("select[name=board]").selectOption("ICSE");
    assert(await welcome.evaluate((el) => el.scrollWidth === el.clientWidth));
    await welcome.getByText("Enter My Workspace").click();
    await guest.getByText("Welcome back, Maya!").waitFor();
    await guest.reload();
    await guest.getByText("Class 9 · ICSE", { exact: false }).first().waitFor();
    await guest.getByText("0 questions", { exact: true }).first().waitFor();
    await guest.goto(base + "/test");
    await guest
      .locator(".pick[aria-pressed=true]")
      .filter({ hasText: /^9$/ })
      .waitFor();
    await guest.close();
    console.log("Mobile guest setup and reload passed");
    const r = await go("/");
    const html = await r.text();
    assert(
      html.includes("Take Test") &&
        !/Loading workspace|Welcome back, Ayaan/.test(html),
    );
    await p
      .getByRole("heading", { name: "Welcome to PaperVault AI" })
      .waitFor();
    await click("Try 1-Click Judge Demo (Class 10 Sample)");
    await p.getByText("Welcome back, Demo Student!").waitFor();
    assert(!(await vault()).active);
    assert((await vault()).attempts.length >= 4);
    console.log(
      "Welcome, demo, attempts, no active exam",
      await p.locator("header .engine").innerText(),
    );
    const fit = async () => {
      const delta = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(delta, 0);
      const control = btn("Ask Coach");
      await control.click({ trial: true });
      const a = await control.boundingBox();
      assert(a.x >= 0 && a.x + a.width <= p.viewportSize().width);
      for (const el of await p
        .locator(
          "aside .account-btn,aside nav a,header .account-btn,#nl-badge-frame",
        )
        .all()) {
        const b = await el.boundingBox();
        if (b)
          assert(
            b.x >= a.x + a.width ||
              a.x >= b.x + b.width ||
              b.y >= a.y + a.height ||
              a.y >= b.y + b.height,
          );
      }
      console.log("fit", p.viewportSize().width, delta, a);
    };
    await fit();
    await click("Ask Coach");
    const panel = p.locator(".coach-panel");
    await click("Step-by-Step Solver");
    const picker = panel.locator("input[type=file]");
    assert.equal(
      await picker.getAttribute("accept"),
      "image/png,image/jpeg,image/webp,image/*",
    );
    await panel.locator("textarea").fill("Solve 5x + 2 = 47");
    await click("Send message");
    await panel.locator(".katex").first().waitFor();
    await click("Add to My Vault");
    await panel.getByText(/Saved to Mathematics/).waitFor();
    assert.equal((await vault()).questions[0].answer, "x = 9");
    await click("Clear Chat");
    const img = await sharp(
      Buffer.from(
        '<svg width="1100" height="190" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><text x="60" y="115" font-size="65" font-family="Arial">Solve 4x + 2 = 18</text></svg>',
      ),
    )
      .webp({ lossless: true })
      .toBuffer();
    await picker.setInputFiles({
      name: "exercise.webp",
      mimeType: "image/webp",
      buffer: img,
    });
    await click("Send message");
    await btn("Add to My Vault").waitFor({ timeout: 60000 });
    await click("Add to My Vault");
    await panel.getByText(/Saved to Mathematics/).waitFor();
    assert.equal((await vault()).questions[0].answer, "x = 4");
    await click("Close Study Coach");
    console.log("Typed and OCR Coach saved");
    await go("/upload");
    await p
      .getByText("Messy WhatsApp Physics Worksheet", { exact: false })
      .first()
      .click();
    await p.getByText("0 questions saved", { exact: true }).waitFor();
    assert.equal(await btn("Add copy anyway").count(), 3);
    await go("/vault");
    const caret = async (selector) => {
      const el = p.locator(selector);
      await el.waitFor();
      assert(
        await el.evaluate((x) => {
          const s = getComputedStyle(x);
          return (
            s.appearance === "none" &&
            s.backgroundImage === "none" &&
            s.whiteSpace === "nowrap" &&
            x.parentElement.querySelectorAll("svg.pointer-events-none")
              .length === 1
          );
        }),
      );
      console.log(selector, await el.boundingBox());
      await fit();
    };
    const sizes = [
      { width: 375, height: 812 },
      { width: 1440, height: 900 },
    ];
    for (const size of sizes) {
      await p.setViewportSize(size);
      await caret('select[aria-label="Question type"]');
    }
    for (const text of ["State Ohm", "in parallel across 12 V"])
      await p
        .locator("article.question")
        .filter({ hasText: text })
        .getByLabel("Select for Test")
        .check();
    await go("/test");
    await click("Practice selected (2)");
    await p.waitForURL("**/test/run");
    const active = (await vault()).active;
    for (const [i, q] of active.questions.entries()) {
      await p
        .getByLabel("Your answer")
        .fill(
          q.marks === 1
            ? "At constant temperature, the current through a conductor is directly proportional to the potential difference across it. V = I R"
            : "R_eq = 2 ohms, so I = 12 / 2 = 6 A",
        );
      if (!i) await click("Next");
    }
    await btn("Submit Test").first().click();
    await p.waitForURL("**/results/*");
    const a = (await vault()).attempts[0];
    console.log("Physics", a.scores);
    assert.deepEqual(a.scores.slice().sort(), [1, 3]);
    await p.getByText(/Learning Independence Score.*100%/).waitFor();
    await go("/test");
    await click("Continue");
    await click("Continue");
    await p.getByRole("button", { name: /Quick 20M/ }).click();
    await click("Continue");
    await click("Preview & Download Board Paper (PDF)");
    for (const size of sizes) {
      await p.setViewportSize(size);
      await caret(".paper-fields select");
    }
    await go("/evaluation");
    await click("Run Live Parser Benchmark");
    await p.locator(".lab-metrics").waitFor();
    const stats = await p.locator("main").innerText();
    assert.equal((stats.match(/100%/g) || []).length >= 5, true);
    assert.match(stats, /11 of 11 inputs passed/);
    assert.match(stats, /75\/75/);
    console.log("11/11 benchmark", await p.locator("main footer").innerText());
    for (const ext of [".js", ".css"]) {
      const group = [...assets].filter(([path]) => path.endsWith(ext));
      assert(group.length);
      console.log(ext, group.length, "distinct");
      assert(
        group.every(
          ([, v]) =>
            v[0] === 200 && v[1].includes(ext === ".js" ? "javascript" : "css"),
        ),
      );
    }
    console.log("errors", issues, bad);
    assert.deepEqual(issues, []);
    assert.deepEqual(bad, []);
  } finally {
    await browser.close();
  }
})();
