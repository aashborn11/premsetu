import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Keys must never be committed, and .env.example must list every setting the app reads.
const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean)
  .filter((f) => !/\.(png|jpe?g|webp|woff2?|ico|gif)$/.test(f) && !f.startsWith("node_modules/"));

const SECRET = [
  /sk-ant-[A-Za-z0-9_-]{20,}/, // Anthropic
  /\bre_[A-Za-z0-9]{24,}/, // Resend
  /AKIA[0-9A-Z]{16}/, // AWS
  /ghp_[A-Za-z0-9]{30,}/, // GitHub
  /eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, // a signed token such as a Supabase key
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];

test("no keys or private keys in committed files", () => {
  const hits: string[] = [];
  for (const f of tracked) {
    let s: string;
    try { s = readFileSync(f, "utf8"); } catch { continue; }
    for (const re of SECRET) if (re.test(s)) hits.push(`${f}: ${re.source.slice(0, 20)}`);
  }
  assert.deepEqual(hits, []);
});

test("no .env file is committed except the example", () => {
  assert.deepEqual(tracked.filter((f) => /(^|\/)\.env/.test(f) && !f.endsWith(".env.example")), []);
});

test(".env.example lists every setting in lib/env.ts", () => {
  const keys = [...readFileSync("lib/env.ts", "utf8").matchAll(/^ {2}([A-Z][A-Z0-9_]+): z\./gm)].map((m) => m[1]!);
  const ex = readFileSync(".env.example", "utf8");
  const missing = keys.filter((k) => k !== "PREMSETU_DEMO" && !new RegExp(`^#?\\s*${k}=`, "m").test(ex));
  assert.deepEqual(missing, [], "add these to .env.example");
});

test("no raw HTML or code built from strings in the app (React escapes everything else)", () => {
  const code = tracked.filter((f) => /^(app|components|lib)\/.*\.(ts|tsx)$/.test(f));
  const bad = code.filter((f) => /dangerouslySetInnerHTML|\beval\(|new Function\(/.test(readFileSync(f, "utf8")));
  assert.deepEqual(bad, []);
});
