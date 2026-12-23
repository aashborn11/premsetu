import { test } from "node:test";
import assert from "node:assert/strict";
import { dayMix, rankSuggestions, type Candidate } from "../../lib/rank.ts";

const me = { id: "me", age: 32, mother_tongue: "Gujarati", city: "Pune", state: "Maharashtra", religion: "Hindu", diet: "veg", family_type: "nuclear", marital_status: "never_married", height_cm: 178 };
const none = { mother_tongue: null, city: null, state: null, religion: null, diet: null, family_type: null };
const person = (id: string, x: Partial<Candidate> = {}): Candidate => ({ id, facts: none, prefs: null, photo: true, activeDays: 1, seen: false, ...x });
const wants = (age_min: number, age_max: number) => ({ age_min, age_max, religions: [], states: [], marital: [] });
const order = (xs: Candidate[], day = "2026-12-23") => rankSuggestions(me, xs, day).map((r) => r.id);

test("someone whose own wishes I fit comes before someone whose wishes I miss", () => {
  assert.deepEqual(order([person("no", { prefs: wants(24, 28) }), person("yes", { prefs: wants(28, 36) })]), ["yes", "no"]);
});

test("people I have opened already step back behind fresh ones", () => {
  assert.deepEqual(order([person("seen", { seen: true }), person("fresh")]), ["fresh", "seen"]);
});

test("shared facts lift a person and are handed back, for the line on the card", () => {
  const r = rankSuggestions(me, [person("a"), person("b", { facts: { ...none, state: "Maharashtra", diet: "veg", mother_tongue: "Gujarati" } })], "2026-12-23");
  assert.equal(r[0]!.id, "b");
  assert.deepEqual(r[0]!.common.map((c) => c.kind), ["place", "tongue", "diet"]);
});

test("the shuffle is steady within a day and changes the order of equals between days", () => {
  const xs = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => person(id));
  assert.deepEqual(order(xs), order([...xs].reverse()));
  const days = new Set(["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26"].map((d) => order(xs, d).join("")));
  assert.ok(days.size > 1, "the same order every day");
  assert.ok(dayMix("a", "b", "x") >= 0 && dayMix("a", "b", "x") <= 1);
});
