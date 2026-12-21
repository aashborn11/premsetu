import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { imageSize } from "../../lib/image-size.ts";

test("image sizes are read from the header without decoding", () => {
  // Real WebP files in the repo.
  for (const f of readdirSync("public/art").filter((n) => n.endsWith(".webp"))) {
    const s = imageSize(readFileSync(`public/art/${f}`));
    assert.deepEqual(s, { w: 480, h: 600 }, f);
  }
  // A PNG header that claims 60000 x 60000 pixels (a "decompression bomb").
  const png = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);
  png.writeUInt32BE(13, 8); png.write("IHDR", 12, "ascii"); png.writeUInt32BE(60000, 16); png.writeUInt32BE(60000, 20);
  assert.deepEqual(imageSize(png), { w: 60000, h: 60000 });
  // A minimal JPEG: SOI, APP0, SOF0 with 1200 x 900.
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x03, 0x84, 0x04, 0xb0, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(imageSize(jpg), { w: 1200, h: 900 });
  assert.equal(imageSize(Buffer.from("not an image")), null);
});
