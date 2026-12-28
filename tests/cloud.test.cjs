const { test } = require("node:test");
const assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");
const { readFileSync } = require("node:fs");
const {
  CloudWriter,
  guestChanges,
  emptyVault,
  readAccount,
} = require("../src/lib/supabase/workspace.ts");
const { seedData } = require("../src/lib/seedData.ts");
const { withDemoHistory } = require("../src/lib/storage.ts");
const student = {
  full_name: "Test Student",
  class_level: 9,
  board: "ICSE",
  preferred_books: ["Maths"],
};
const alice = crypto.randomUUID(),
  bob = crypto.randomUUID();

test("PostgreSQL row policies isolate profiles, vaults, attempts and uploads and guard stale devices", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`create role anon; create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${alice}'),('${bob}');
 create function auth.uid() returns uuid language sql stable as $$ select current_setting('request.jwt.claim.sub',true)::uuid $$;
 grant usage on schema auth to authenticated;
 `);
  const sql = readFileSync("supabase/schema.sql", "utf8");
  await db.exec(sql);
  await db.exec(sql);
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from public.profiles"), {
    code: "42501",
  });
  await assert.rejects(db.query("select read_workspace($1)", [alice]), {
    code: "42501",
  });
  const as = (owner) =>
    db.exec(
      `reset role;set role authenticated; set request.jwt.claim.sub='${owner}'`,
    );
  const save = (owner, expected, revision, vault) =>
    db.query("select save_workspace($1,$2,$3,$4,$5)", [
      owner,
      expected,
      revision,
      student,
      vault,
    ]);
  const read = async (owner) =>
    (await db.query("select read_workspace($1) as data", [owner])).rows[0].data;
  await as(alice);
  const { saveCapture } = require("../src/lib/coach.ts");
  const { detectQuestions } = require("../src/lib/coachEngine.ts");
  const [capture] = detectQuestions("Solve 5x + 2 = 47", {
    classLevel: 9,
    board: "ICSE",
    activeSubjects: ["Mathematics"],
  });
  const vault = saveCapture(
    withDemoHistory(seedData(), Date.now()),
    capture,
    true,
  );
  const { createSubject } = require("../src/lib/subjects.ts");
  vault.subjects = [
    ...vault.subjects,
    createSubject(vault.subjects, "Robotics"),
  ];
  const first = crypto.randomUUID();
  await save(alice, null, first, vault);
  await save(alice, null, first, vault);
  const snapshot = await readAccount(
    { rpc: async () => ({ data: await read(alice) }) },
    alice,
  );
  assert.deepEqual(snapshot.profile, { ...student, subjects: vault.subjects });
  assert.deepEqual(snapshot.vault.subjects, vault.subjects);
  assert.equal(snapshot.vault.attempts.length, 4);
  assert.equal(snapshot.vault.questions[0].answer, "x = 9");
  assert.equal(snapshot.vault.batches[0].name, "Study Coach photo");
  assert.deepEqual(
    snapshot.vault.questions.map((q) => q.id),
    vault.questions.map((q) => q.id),
  );
  await as(bob);
  assert.equal(await read(alice), null);
  for (const table of [
    "profiles",
    "vault_questions",
    "test_attempts",
    "upload_batches",
  ]) {
    assert.equal((await db.query("select * from " + table)).rows.length, 0);
    assert.equal(
      (await db.query("delete from " + table + " returning *")).rows.length,
      0,
    );
    if (table !== "profiles")
      await assert.rejects(
        db.query(
          "insert into " + table + " (id,user_id,payload) values ('q',$1,$2)",
          [alice, { id: "q" }],
        ),
        { code: "42501" },
      );
  }
  await assert.rejects(save(alice, first, crypto.randomUUID(), emptyVault()), {
    code: "42501",
  });
  await save(bob, null, crypto.randomUUID(), vault);
  await assert.rejects(
    db.query("update profiles set id=$1", [crypto.randomUUID()]),
    { code: "42501" },
  );
  await as(alice);
  await assert.rejects(save(alice, null, crypto.randomUUID(), emptyVault()), {
    code: "40001",
  });
  await assert.rejects(
    save(alice, first, crypto.randomUUID(), {
      ...vault,
      attempts: [{ id: null }],
    }),
  );
  assert.equal((await read(alice)).revision, first);
  await save(alice, first, crypto.randomUUID(), emptyVault());
  assert.equal((await read(alice)).vault.questions.length, 0);
  await as(bob);
  assert.equal((await read(bob)).vault.questions.length, vault.questions.length);
});
test("migration copies guest uploads once without demo content", () => {
  const g = withDemoHistory(seedData());
  assert.equal(guestChanges(g, emptyVault()), null);
  g.batches.push({ ...g.batches[0], id: "abc" });
  g.questions.push({ ...g.questions[0], id: "abc-0", batchId: "abc" });
  const { merged } = guestChanges(g, emptyVault());
  assert.equal(merged.questions.length, 1);
  assert.equal(merged.attempts.length, 0);
  assert.equal(guestChanges(g, merged), null);
});
test("writer coalesces edits and retains an idempotent retry after network failure", async () => {
  const sent = [],
    states = [];
  const writer = new CloudWriter(
    {
      rpc: async (_, body) => {
        sent.push(body);
        if (sent.length === 1) throw Error();
        return { data: body.version_id };
      },
    },
    alice,
    null,
    (x) => states.push(x),
  );
  writer.queue({ profile: student, vault: emptyVault() });
  await writer.flush();
  assert.equal(states.at(-1), "Sync paused");
  writer.queue({ profile: student, vault: seedData() });
  writer.queue({
    profile: { ...student, full_name: "New" },
    vault: seedData(),
  });
  await writer.flush();
  writer.close();
  assert.equal(sent[0].version_id, sent[1].version_id);
  assert.equal(sent[2].expected, sent[1].version_id);
  assert.equal(sent[2].student.full_name, "New");
  assert.equal(states.at(-1), "Cloud Synced");
});
