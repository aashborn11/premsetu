import { test } from "node:test";
import assert from "node:assert/strict";
import { talkPoints } from "../../lib/talk.ts";
import { translator } from "../../lib/i18n-dict.ts";

const me = { city: "Pune", religion: "Hindu", mother_tongue: "Gujarati", diet: "veg", family_type: "nuclear", prompts: [] };
const keys = (x: ReturnType<typeof talkPoints>) => x.map((p) => p.key);

test("asks about what differs, starts with their own words and always ends with the wedding question", () => {
  const p = talkPoints(me, { city: "Lucknow", religion: "Muslim", mother_tongue: "Urdu", diet: "non_veg", family_type: "joint", prompts: [{ q: "values", a: "Being on time for the people who wait for you." }] }, "en");
  assert.deepEqual(keys(p), ["tk.quote", "tk.city", "tk.faith", "tk.food", "tk.home", "tk.wedding"]);
  assert.equal(p[0]!.vars!.x, "Being on time for the people who wait for you");
});

test("two people who are alike get the questions every couple needs; empty fields and case never count as a difference", () => {
  const p = talkPoints(me, { city: " pune", religion: "Hindu", mother_tongue: "gujarati", diet: null, family_type: null, prompts: null }, "en");
  assert.deepEqual(keys(p), ["tk.work", "tk.parents", "tk.children", "tk.money", "tk.wedding"]);
});

test("every point has words in both languages with nothing left unfilled", () => {
  const p = [...talkPoints(me, { city: "Kochi", religion: "Christian", mother_tongue: "Malayalam", diet: "non_veg", family_type: "joint", prompts: [{ q: "laugh", a: "My students, mostly." }] }, "hi", 20)];
  for (const lang of ["en", "hi"] as const) for (const x of p) assert.ok(!/[{}]/.test(translator(lang)(x.key, { name: "Priya", ...x.vars })), x.key);
  assert.equal(p.length, 11);
});
