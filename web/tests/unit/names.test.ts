import { test } from "node:test";
import assert from "node:assert/strict";
import { nameProps } from "../../lib/fields.ts";

test("only a very long name is set smaller in a heading", () => {
  for (const n of ["Rohan Mehta", "Siddharth", "Harleen Kaur Dhillon", "प्रियंका शर्मा"]) assert.equal(nameProps(n).className, undefined, n);
  for (const n of ["Thiruvenkatasubramanian", "Lakshminarasimhamma Iyer"]) assert.equal(nameProps(n).className, "name-long", n);
});
