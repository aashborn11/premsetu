import { test } from "node:test";
import assert from "node:assert/strict";
import { usesKundali } from "../../lib/faith.ts";
import { mangalOf, type Mangal } from "../../lib/astro/koota.ts";
import { mangalClash, mangalPair } from "../../lib/astro/mangal-text.ts";

test("kundali is offered to Hindu and Jain families, and to anyone who added birth details", () => {
  assert.ok(usesKundali("Hindu") && usesKundali("Jain"));
  for (const r of ["Muslim", "Christian", "Sikh", "Buddhist", "Parsi", "Jewish", "No religion", "Other", null, undefined, ""]) {
    assert.equal(usesKundali(r), false, String(r));
    assert.equal(usesKundali(r, true), true, String(r));
  }
});

test("Mangal dosha is one answer per person: no, mild or yes", () => {
  assert.equal(mangalOf({ manglikMoon: true, manglikLagna: true }), "yes");
  assert.equal(mangalOf({ manglikMoon: true, manglikLagna: false }), "mild");
  assert.equal(mangalOf({ manglikMoon: false, manglikLagna: true }), "mild");
  assert.equal(mangalOf({ manglikMoon: false, manglikLagna: false }), "no");
  // No birth time: only the Moon can be checked, so its answer stands.
  assert.equal(mangalOf({ manglikMoon: true, manglikLagna: null }), "yes");
  assert.equal(mangalOf({ manglikMoon: false, manglikLagna: null }), "no");
});

test("a family's own manglik answer is pointed out only when the chart plainly says otherwise", () => {
  assert.equal(mangalClash("yes", "no"), "yes");
  assert.equal(mangalClash("no", "yes"), "no");
  for (const [said, chart] of [["yes", "mild"], ["no", "mild"], ["yes", "yes"], ["no", "no"], ["dont_know", "yes"], [null, "yes"]] as const) {
    assert.equal(mangalClash(said, chart), null, `${said} ${chart}`);
  }
});

test("the line for the two of you names a mild dosha as mild, whoever has it", () => {
  const t = ((k: string) => k) as unknown as Parameters<typeof mangalPair>[0];
  const say = (a: Mangal, b: Mangal) => mangalPair(t, a, b, "Sneha");
  assert.deepEqual([say("no", "no"), say("yes", "yes"), say("mild", "mild")], ["gm.mNone", "gm.mBoth", "gm.mBothMild"]);
  assert.deepEqual([say("yes", "no"), say("mild", "no"), say("no", "yes"), say("no", "mild")], ["gm.mYou", "gm.mYouMild", "gm.mThem", "gm.mThemMild"]);
  assert.deepEqual([say("yes", "mild"), say("mild", "yes")], ["gm.mYesMild", "gm.mMildYes"]);
});
