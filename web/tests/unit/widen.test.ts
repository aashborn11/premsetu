import { test } from "node:test";
import assert from "node:assert/strict";
import { canWiden, widen } from "../../lib/widen.ts";

const p = { age_min: 27, age_max: 36, religions: ["hindu"], states: [], marital: ["never_married"] };

test("age widens by 3 each side and keeps the rest", () => {
  assert.deepEqual(widen(p, "age"), { ...p, age_min: 24, age_max: 39 });
  assert.deepEqual(widen({ ...p, age_min: 19, age_max: 79 }, "age"), { ...p, age_min: 18, age_max: 80 });
});

test("a choice that is already open is not offered", () => {
  assert.equal(canWiden(p, "state"), false);
  assert.equal(canWiden(p, "religion"), true);
  assert.equal(canWiden({ ...p, age_min: 18, age_max: 80 }, "age"), false);
  assert.deepEqual(widen(p, "religion").religions, []);
  assert.deepEqual(widen(p, "religion").marital, ["never_married"]);
});
