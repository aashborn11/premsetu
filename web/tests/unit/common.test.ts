import { test } from "node:test";
import assert from "node:assert/strict";
import { inCommon, prefFit, type CommonFacts } from "../../lib/common.ts";

const base: CommonFacts = { mother_tongue: null, city: null, state: null, religion: null, diet: null, family_type: null };

test("same city and state shows the city; same state only shows the state", () => {
  const a = { ...base, city: "Jaipur", state: "Rajasthan" };
  assert.deepEqual(inCommon(a, { ...base, city: "jaipur ", state: "Rajasthan" }), [{ kind: "place", value: "jaipur " }]);
  assert.deepEqual(inCommon(a, { ...base, city: "Udaipur", state: "Rajasthan" }), [{ kind: "place", value: "Rajasthan" }]);
  // Same city name in another state is not a match.
  assert.deepEqual(inCommon(a, { ...base, city: "Jaipur", state: "Odisha" }), []);
});

test("blank fields never count as shared", () => {
  assert.deepEqual(inCommon(base, base), []);
  assert.deepEqual(inCommon({ ...base, diet: "veg" }, base), []);
});

test("collects every shared fact in a fixed order", () => {
  const a = { mother_tongue: "Hindi", city: "Pune", state: "Maharashtra", religion: "Hindu", diet: "veg", family_type: "joint" };
  assert.deepEqual(inCommon(a, { ...a, city: "Mumbai" }).map((c) => c.kind), ["place", "tongue", "religion", "diet", "family"]);
});

test("preference fit lists age always and only the parts that were narrowed down", () => {
  const prefs = { age_min: 25, age_max: 30, religions: [], states: ["Kerala"], marital: [] };
  const them = { age: 31, religion: "hindu", state: "Kerala", marital_status: "never_married" };
  assert.deepEqual(prefFit(prefs, them), [{ kind: "age", ok: false }, { kind: "state", ok: true }]);
  assert.deepEqual(prefFit({ ...prefs, religions: ["sikh"], marital: ["never_married"] }, { ...them, age: 30, state: null }),
    [{ kind: "age", ok: true }, { kind: "religion", ok: false }, { kind: "marital", ok: true }, { kind: "state", ok: false }]);
});

test("preference fit covers manglik and height when the viewer set them", () => {
  const prefs = { age_min: 25, age_max: 32, religions: [], states: [], marital: [], no_manglik: true, min_height: 160 };
  const them = { age: 28, religion: null, state: null, marital_status: "never_married", manglik: "yes", height_cm: 155 };
  assert.deepEqual(prefFit(prefs, them), [{ kind: "age", ok: true }, { kind: "manglik", ok: false }, { kind: "height", ok: false }]);
  assert.deepEqual(prefFit(prefs, { ...them, manglik: "dont_know", height_cm: 165 }).map((f) => f.ok), [true, true, true]);
});

test("a community preference matches part of the community, any case", () => {
  const p = { age_min: 20, age_max: 40, religions: [], states: [], marital: [], community: "agar" };
  const base = { age: 30, religion: "Hindu", state: "Delhi", marital_status: "never_married" };
  assert.deepEqual(prefFit(p, { ...base, community: "Agarwal Baniya" }).find((f) => f.kind === "community"), { kind: "community", ok: true });
  assert.deepEqual(prefFit(p, { ...base, community: "Rajput" }).find((f) => f.kind === "community"), { kind: "community", ok: false });
  assert.deepEqual(prefFit(p, { ...base, community: null }).find((f) => f.kind === "community"), { kind: "community", ok: false });
  assert.equal(prefFit({ ...p, community: null }, base).some((f) => f.kind === "community"), false);
});

test("vegetarian-only preference: veg and vegan fit, others and unknown do not", () => {
  const base = { age_min: 20, age_max: 40, religions: [], states: [], marital: [], veg_only: true };
  const fit = (diet: string | null) => prefFit(base, { age: 30, religion: null, state: null, marital_status: "never_married", diet }).find((f) => f.kind === "veg")!.ok;
  assert.equal(fit("veg"), true);
  assert.equal(fit("vegan"), true);
  assert.equal(fit("eggetarian"), false);
  assert.equal(fit(null), false);
});
