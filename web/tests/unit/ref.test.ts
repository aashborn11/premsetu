import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRef, refText } from "../../lib/ref.ts";

test("PremSetu IDs read the way people type them", () => {
  assert.equal(refText(10234), "PS10234");
  for (const s of ["PS10234", "ps 10234", "PS-10234", " 10234 ", "ps#10234", "PS१०२३४"]) assert.equal(parseRef(s), 10234, s);
  for (const s of ["", "PS", "PS12", "hello", "10234; drop table", "PS10234x", "1".repeat(12), null, 5]) assert.equal(parseRef(s), null, String(s));
});
