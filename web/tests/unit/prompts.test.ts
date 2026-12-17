import { test } from "node:test";
import assert from "node:assert/strict";
import { promptsSchema } from "../../lib/validation.ts";

const parse = (o: Record<string, string>) => promptsSchema.safeParse(o);

test("empty slots are skipped; filled ones kept in order", () => {
  const r = parse({ q0: "", a0: "", q1: "food", a1: "  Dosa  ", q2: "sunday", a2: "Cricket" });
  assert.ok(r.success);
  assert.deepEqual(r.data, [{ q: "food", a: "Dosa" }, { q: "sunday", a: "Cricket" }]);
});

test("question without answer, answer without question, repeats and contact details are refused", () => {
  const issues = (o: Record<string, string>) => {
    const r = parse(o);
    assert.ok(!r.success);
    return r.error.issues.map((i) => i.path.join("."));
  };
  assert.deepEqual(issues({ q0: "food", a0: "" }), ["a0"]);
  assert.deepEqual(issues({ q0: "", a0: "Hello there" }), ["q0"]);
  assert.deepEqual(issues({ q0: "food", a0: "a", q1: "food", a1: "b" }), ["q1"]);
  assert.deepEqual(issues({ q0: "food", a0: "Call me on 98765 43210" }), ["a0"]);
});

test("unknown question ids count as no question", () => {
  const r = parse({ q0: "salary", a0: "" });
  assert.ok(r.success);
  assert.deepEqual(r.data, []);
});
