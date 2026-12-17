import { test } from "node:test";
import assert from "node:assert/strict";
import { inCommon, type CommonFacts } from "../../lib/common.ts";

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
