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

test("habits: asks when one says no and the other does not; a blank is not an answer", () => {
  const same = { ...me, prompts: [] };
  assert.ok(keys(talkPoints({ ...me, smokes: "no", drinks: "no" }, { ...same, smokes: "no", drinks: "sometimes" }, "en")).includes("tk.habits"));
  assert.ok(!keys(talkPoints({ ...me, smokes: "no" }, { ...same, smokes: null }, "en")).includes("tk.habits"));
  assert.ok(!keys(talkPoints({ ...me, drinks: "sometimes" }, { ...same, drinks: "yes" }, "en")).includes("tk.habits"));
});

test("moving: two people who would both rather stay get their own question about the city", () => {
  const p = keys(talkPoints({ ...me, moves: "no" }, { ...me, city: "Kochi", moves: "no" }, "en"));
  assert.ok(p.includes("tk.stay") && !p.includes("tk.city"));
  assert.ok(keys(talkPoints({ ...me, moves: "no" }, { ...me, city: "Kochi", moves: "maybe" }, "en")).includes("tk.city"));
});

test("every point has words in both languages with nothing left unfilled", () => {
  const p = [...talkPoints({ ...me, smokes: "no" }, { city: "Kochi", religion: "Christian", mother_tongue: "Malayalam", diet: "non_veg", family_type: "joint", smokes: "yes", prompts: [{ q: "laugh", a: "My students, mostly." }] }, "hi", 20)];
  for (const lang of ["en", "hi"] as const) for (const x of p) assert.ok(!/[{}]/.test(translator(lang)(x.key, { name: "Priya", ...x.vars })), x.key);
  assert.equal(p.length, 12);
});
