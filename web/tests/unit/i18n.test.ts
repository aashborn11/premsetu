import { test } from "node:test";
import assert from "node:assert/strict";
import { DICTS, translator } from "../../lib/i18n-dict.ts";

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

test("Hindi has every key, with the same {placeholders} as English", () => {
  for (const [k, en] of Object.entries(DICTS.en)) {
    const hi = DICTS.hi[k as keyof typeof DICTS.en];
    assert.equal(typeof hi, "string", `missing hi: ${k}`);
    assert.equal(vars(hi), vars(en), `placeholders differ: ${k}`);
  }
});

test("translator fills placeholders and keeps English as default copy", () => {
  assert.equal(translator("en")("mem.title", { price: "₹499" }), "Membership: ₹499, once");
  assert.match(translator("hi")("mem.title", { price: "₹499" }), /₹499/);
  assert.equal(translator("hi")("browse.page", { n: 2, total: 5 }), "पन्ना 2 / 5");
});

import { readFileSync } from "node:fs";
import { localise, heightText, managedText } from "../../lib/i18n-dict.ts";

test("every message a form can show has a Hindi version", () => {
  const files = ["lib/validation.ts", "app/actions.ts", "lib/auth.ts", "lib/photos.ts"];
  const found: string[] = [];
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/"([A-Z][^"]{6,}[.])"/g)) found.push(m[1]!);
  }
  found.push("Men must be at least 21 to marry in India.", "Women must be at least 18 to marry in India.");
  assert.ok(found.length > 25, `only ${found.length} messages found`);
  const missing = found.filter((m) => localise("hi", m) === m);
  assert.deepEqual(missing, []);
  assert.equal(localise("en", "Saved."), "Saved.");
  assert.match(localise("hi", "We sent a link to a@b.in. Open it to confirm your email, then log in."), /a@b\.in/);
});

test("profile facts read naturally in Hindi", () => {
  const t = translator("hi");
  assert.equal(heightText(t, 165), "5\u00a0फ़ुट\u00a05\u00a0इंच (165 cm)"); // no-break spaces
  assert.equal(managedText(t, "self", "female"), null);
  assert.match(managedText(t, "parent", "female")!, /माता-पिता/);
});

test("the profile editor is sent every word it uses", async () => {
  const { readFileSync } = await import("node:fs");
  const { EDIT_KEYS } = await import("../../lib/i18n-keys.ts");
  const src = readFileSync("app/me/edit/profile-form.tsx", "utf8");
  const used = new Set([...src.matchAll(/"((?:p|ed|browse|common)\.[A-Za-z0-9.]+)"/g)].map((m) => m[1]!));
  assert.deepEqual([...used].filter((k) => !(EDIT_KEYS as readonly string[]).includes(k)), []);
});

test("the guided profile is sent every word it uses", async () => {
  const { START_KEYS } = await import("../../lib/i18n-keys.ts");
  const src = readFileSync("app/me/start/step-form.tsx", "utf8") + readFileSync("app/me/edit/photo-form.tsx", "utf8") + readFileSync("components/photo-picker.tsx", "utf8");
  const used = new Set([...src.matchAll(/"((?:p|ed|gs|browse|common|crop|err)\.[A-Za-z0-9.]+)"/g)].map((m) => m[1]!));
  assert.deepEqual([...used].filter((k) => !(START_KEYS as readonly string[]).includes(k)), []);
});
