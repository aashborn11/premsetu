// The settings that decide between the demo and real members, and what a team password alone is worth.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readEnv } from "../../lib/env.ts";
import { levelOf } from "../../lib/sign-in-level.ts";

const SECRET = "test-only-secret-0123456789-0123456789-0123456789";
const REAL = { NODE_ENV: "production", VERCEL: "1", PREMSETU_MODE: "supabase", DATABASE_URL: "postgresql://postgres.abc:pw@aws-0-ap-south-1.pooler.supabase.com:6543/postgres", SESSION_SECRET: SECRET,
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service", PAYMENT_PROVIDER: "none", UPI_ID: "premsetu@okaxis" } as const;

test("with no settings on Vercel the site is the demo", () => {
  const e = readEnv({ NODE_ENV: "production", VERCEL: "1" });
  assert.deepEqual([e.PREMSETU_MODE, e.DATABASE_URL, e.PREMSETU_DEMO], ["local", "pglite", "1"]);
});

test("with real members the demo is off, even if its old setting is still there", () => {
  assert.equal(readEnv({ ...REAL }).PREMSETU_DEMO, "0");
  assert.equal(readEnv({ ...REAL, PREMSETU_DEMO: "1" }).PREMSETU_DEMO, "0");
});

test("half-finished settings stop the site instead of opening it", () => {
  const noMode = { ...REAL, PREMSETU_MODE: undefined };
  assert.throws(() => readEnv({ ...noMode }), /PREMSETU_MODE must be supabase/, "the sample logins never run on a real database");
  assert.throws(() => readEnv({ ...noMode, PREMSETU_DEMO: "1" }), /PREMSETU_MODE must be supabase/);
  assert.throws(() => readEnv({ ...REAL, DATABASE_URL: "pglite" }), /real DATABASE_URL/);
  assert.throws(() => readEnv({ ...REAL, SUPABASE_SERVICE_ROLE_KEY: "" }), /Supabase mode needs/);
  assert.throws(() => readEnv({ ...REAL, UPI_ID: undefined }), /needs UPI_ID/);
  assert.throws(() => readEnv({ ...REAL, PAYMENT_PROVIDER: "mock" }), /mock payment provider/);
  assert.throws(() => readEnv({ NODE_ENV: "production", DATABASE_URL: "postgresql://postgres:pw@127.0.0.1:54329/postgres", PREMSETU_DEMO: "1", SESSION_SECRET: SECRET }), /only for the demo database/);
});

test("only this person's own token with the second step counts as the second step", () => {
  const token = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`;
  assert.equal(levelOf(token({ sub: "me", aal: "aal2" }), "me"), "aal2");
  for (const t of [token({ sub: "me", aal: "aal1" }), token({ sub: "me" }), token({ sub: "other", aal: "aal2" }), "nonsense", "", null, undefined]) assert.equal(levelOf(t, "me"), "aal1");
});
