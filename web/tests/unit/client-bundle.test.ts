import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// The two-language dictionary is about 170 KB of script. Client components must get only the strings
// they need from the server (lib/i18n-keys.ts, lib/i18n-client.ts), never import the dictionary itself.
function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.tsx?$/.test(n)) out.push(p);
  }
  return out;
}

test("no client component imports the dictionary at runtime", () => {
  const bad = [...files("app"), ...files("components")].filter((f) => {
    const s = readFileSync(f, "utf8");
    if (!/^["']use client["']/m.test(s)) return false;
    return /^import (?!type )[^;]*from "@\/lib\/(i18n-dict|i18n)";/m.test(s);
  });
  assert.deepEqual(bad, []);
});

test("the label helpers stay free of the dictionary", () => {
  const s = readFileSync("lib/i18n-labels.ts", "utf8");
  assert.doesNotMatch(s, /^import (?!type )[^;]*i18n-dict/m);
});
