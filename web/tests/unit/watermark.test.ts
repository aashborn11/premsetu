import { test } from "node:test";
import assert from "node:assert/strict";
import { markText, markTile } from "../../lib/watermark.ts";

test("photo mark names the viewer's ID and cannot break out of its SVG", () => {
  assert.equal(markText(10045), "PremSetu · PS10045");
  assert.equal(markText(null), "");
  assert.equal(markTile(""), undefined);
  const tile = decodeURIComponent(markTile('a"><script>x</script>')!);
  assert.ok(!tile.includes("<script>"));
  assert.ok(tile.startsWith('url("data:image/svg+xml,'));
});
