// Use an isolated local build with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3092.
// Real Supabase browser SDK, intercepted Auth and PostgREST. No external accounts.
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw Error("Run only against the local fixture build.");
const db = new Map(),
  users = new Map(),
  issues = [];
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
let confirmation, challenge;
const mock = createServer(async (req, res) => {
  let input = "";
  for await (const chunk of req) input += chunk;
  if (req.url.startsWith("/auth/v1/user")) {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(confirmation?.user));
    return;
  }
  const body = JSON.parse(input || "{}");
  const digest = Buffer.from(
    await crypto.subtle.digest(
      "SHA-256",
      Buffer.from(body.code_verifier || ""),
    ),
  ).toString("base64url");
  if (body.auth_code !== "fixture-code" || !challenge || digest !== challenge) {
    res.writeHead(400);
    res.end();
    return;
  }
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(confirmation));
});
const waiting = "Cloud Synced";
async function visit(width, email, google = false) {
  const p = await browser.newPage({
    viewport: { width, height: width === 375 ? 812 : 900 },
  });
  await p.addInitScript(() => localStorage.setItem("pv_onboarded", "1"));
  p.setDefaultTimeout(45000);
  p.on("console", (m) => {
    if (m.type() === "error" || /hydration failed/i.test(m.text()))
      issues.push(m.text().slice(0, 100));
  });
  p.on("pageerror", (e) => issues.push(e.message));
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const sync = () =>
    p.waitForSelector('header [title="Cloud Synced"]', { state: "attached" });
  const fit = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await p.route("http://127.0.0.1:3092/**", async (r) => {
    const req = r.request(),
      path = new URL(req.url()).pathname;
    const reply = (json) => r.fulfill({ json });
    if (path.endsWith("/logout")) return r.fulfill({ status: 204 });
    if (path.endsWith("/settings")) return reply({ external: { google } });
    const oauth = path.endsWith("/authorize");
    const body = oauth ? { email } : req.postDataJSON();
    if (oauth || path.endsWith("/signup") || path.endsWith("/token")) {
      const id = users.get(body.email) ?? crypto.randomUUID();
      users.set(body.email, id);
      const jwt =
        [
          { alg: "HS256", typ: "JWT" },
          { sub: id, exp: Math.floor(Date.now() / 1000) + 3600 },
        ]
          .map((o) => Buffer.from(JSON.stringify(o)).toString("base64url"))
          .join(".") + ".dGVzdA";
      const token = {
        access_token: jwt,
        refresh_token: crypto.randomUUID(),
        token_type: "bearer",
        expires_in: 3600,
        user: {
          id,
          aud: "authenticated",
          email: body.email,
          user_metadata: google ? { full_name: "Maya Singh" } : {},
          app_metadata: {},
          created_at: new Date().toISOString(),
        },
      };
      if (oauth) {
        const params = new URL(req.url()).searchParams;
        assert.equal(params.get("provider"), "google");
        assert.equal(params.get("prompt"), "select_account");
        assert.equal(
          params.get("scopes"),
          "https://www.googleapis.com/auth/userinfo.email",
        );
        assert.equal(params.get("redirect_to"), base + "/auth/callback");
        challenge = params.get("code_challenge");
        confirmation = token;
        return r.fulfill({
          status: 302,
          headers: {
            location: base + "/auth/callback?code=fixture-code&next=%2F",
          },
        });
      }
      if (path.endsWith("/signup")) {
        challenge = body.code_challenge;
        confirmation = token;
        return reply(token.user);
      }
      return reply(token);
    }
    if (path.endsWith("/read_workspace"))
      return reply(db.get(body.owner_id) ?? null);
    if (path.endsWith("/save_workspace")) {
      assert.equal(db.get(body.owner_id)?.revision ?? null, body.expected);
      db.set(body.owner_id, {
        profile: body.student,
        vault: body.snapshot,
        revision: body.version_id,
      });
      return reply(body.version_id);
    }
    throw Error(path);
  });
  const signup = !users.has(email);
  if (signup) {
    await p.goto(base + "/upload");
    await p.getByText("Type / Paste Text", { exact: false }).first().click();
    await p
      .getByLabel("Raw questions")
      .fill(
        "1. Define the resistance of a wire.\n2. Calculate the current in a 4 ohm resistor across 8 V.",
      );
    await click("Auto-sort questions");
    await p
      .getByText(/questions saved/)
      .first()
      .waitFor();
    await p.goto(base + "/");
    await p.click("header .account-btn");
    await click("Sign Up");
  } else await p.goto(base + "/login");
  await p.getByLabel("Email", { exact: true }).fill(email);
  await p.getByLabel("Password", { exact: true }).fill(crypto.randomUUID());
  assert.equal(await btn("Continue with Google").isEnabled(), true);
  await fit();
  await click("Continue with Google");
  if (!google) {
    await p.getByText(/Google sign-in isn’t enabled/).waitFor();
    await click(signup ? "Create Account" : "Sign in with email");
  }
  if (signup) {
    if (!google) {
      await p.getByText(/Check your email/).waitFor();
      await p.goto(
        base + "/auth/callback?code=fixture-code&next=//example.invalid",
      );
      assert.equal(new URL(p.url()).origin, base);
      await p.getByLabel("Student Name").fill("Maya Singh");
    } else
      assert.equal(
        await p.getByLabel("Student Name").inputValue(),
        "Maya Singh",
      );
    await p
      .getByRole("combobox", { name: "Class", exact: true })
      .selectOption("9");
    await p
      .getByRole("combobox", { name: "Board", exact: true })
      .selectOption("ICSE");
    await p.getByLabel("Favorite Reference Books").fill("Maths, Physics");
    await p
      .locator(".account-panel")
      .getByRole("button", { name: "Add Subject" })
      .click();
    await click("Create Custom Subject");
    await p.getByLabel("Subject Name").fill("Robotics");
    await p.getByLabel(/Starter chapters/).fill("Sensors");
    await click("Create Subject");
    await click("Open my workspace");
    await sync();
    assert.equal(db.get(users.get(email)).vault.questions.length, 0);
    await click("Migrate Guest Data to My Account");
    await sync();
    await p.click("header .account-btn");
    await click("Edit Profile");
    await p.getByLabel("Student Name").fill("Maya R");
    await p
      .locator(".account-panel")
      .getByRole("button", { name: "Add Subject" })
      .click();
    await click("French");
    await click("Done");
    await click("Save Profile");
    await sync();
    await p.reload();
  } else await click("Open dashboard");
  await p.getByRole("heading", { name: "Welcome back, Maya R!" }).waitFor();
  await p.getByText("2 questions", { exact: true }).first().waitFor();
  await sync();
  await fit();
  const saved = db.get(users.get(email));
  assert.deepEqual(saved.profile.preferred_books, ["Maths", "Physics"]);
  assert.equal(saved.profile.class_level, 9);
  assert.ok(
    saved.profile.subjects.some(
      (c) => c.name === "Robotics" && c.suggestedChapters.includes("Sensors"),
    ),
  );
  assert.ok(saved.profile.subjects.some((c) => c.name === "French"));
  assert.equal(saved.vault.questions.length, 2);
  assert.equal(saved.vault.attempts.length, 0);
  await p.goto(base + "/test");
  await sync();
  assert.equal(await btn("9").getAttribute("aria-pressed"), "true");
  await p.click("header .account-btn");
  await p.getByRole("dialog").getByText(waiting).waitFor();
  await click("Sign Out");
  await p.waitForSelector(
    "header .account-btn[aria-label='Sign In / Create Account']",
  );
  assert.ok(
    !(await p.evaluate(() => JSON.stringify(localStorage))).includes("Maya R"),
  );
  await p.close();
  console.log(
    width,
    signup
      ? "onboarding, migration, profile edit, reload and sign out"
      : "fresh device sign-in and cloud restore",
    "passed",
  );
}
try {
  await new Promise((resolve, reject) =>
    mock.once("error", reject).listen(3092, "127.0.0.1", resolve),
  );
  const email = "student@example.test";
  await visit(375, email);
  await visit(1440, email);
  await visit(1440, "oauth@example.test", true);
  const failure = await fetch(base + "/auth/callback?error=access_denied", {
    redirect: "manual",
  });
  assert.equal(
    failure.headers.get("location"),
    base + "/login?error=oauth_failed",
  );
  assert.deepEqual(issues, []);
} finally {
  mock.close();
  await browser.close();
}
