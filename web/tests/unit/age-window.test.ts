import { test } from "node:test";
import assert from "node:assert/strict";
import { ageWindow } from "../../lib/age-window.ts";

test("a search starts around the person's own age and never below the legal age", () => {
  assert.deepEqual(ageWindow({ age: 32, gender: "male", seeking: "female" }), { a: 25, b: 34 });
  assert.deepEqual(ageWindow({ age: 26, gender: "female", seeking: "male" }), { a: 24, b: 34 });
  assert.deepEqual(ageWindow({ age: 21, gender: "male", seeking: "female" }), { a: 18, b: 23 });
  assert.deepEqual(ageWindow({ age: 18, gender: "female", seeking: "male" }), { a: 21, b: 26 });
  assert.deepEqual(ageWindow({ age: 80, gender: "male", seeking: "female" }), { a: 73, b: 80 });
  assert.deepEqual(ageWindow({ age: 79, gender: "female", seeking: "male" }), { a: 76, b: 80 });
  for (let age = 18; age <= 80; age++) for (const gender of ["male", "female"]) for (const seeking of ["male", "female"]) {
    const w = ageWindow({ age, gender, seeking });
    assert.ok(w.a >= (seeking === "male" ? 21 : 18) && w.b <= 80 && w.b - w.a >= 4, `${age} ${gender} ${seeking}: ${w.a}-${w.b}`);
  }
});
