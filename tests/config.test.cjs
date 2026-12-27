const test = require("node:test");
const assert = require("node:assert/strict");

test("public config rejects private keys and misplaced values before bundling", () => {
  const url = "https://project.supabase.co";
  const key = "sb_publishable_local_fixture";
  const config = require.resolve("../next.config.ts");
  const original = process.env;
  function load(origin, value) {
    process.env = {
      ...original,
      NEXT_PUBLIC_SUPABASE_URL: origin,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: value,
    };
    delete require.cache[config];
    require(config);
  }
  try {
    load("", "");
    load(url, key);
    load("http://localhost:3092", key);
    assert.throws(() => load(key, key), /project URL/);
    assert.throws(() => load("http://project.supabase.co", key), /HTTPS/);
    assert.throws(() => load(url, ""), /publishable/);
    assert.throws(() => load(url, "sb_secret_" + "fixture"), /publishable/);
    const legacy = (role) =>
      "eyJ0." +
      Buffer.from(JSON.stringify({ role })).toString("base64url") +
      ".fixture";
    load(url, legacy("anon"));
    assert.throws(() => load(url, legacy("service_role")), /publishable/);
  } finally {
    process.env = original;
    delete require.cache[config];
  }
});
