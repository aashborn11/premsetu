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
