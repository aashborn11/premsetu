import { test } from "node:test";
import assert from "node:assert/strict";
import { stripMeta } from "../../lib/strip-meta.ts";

const seg = (marker: number, body: string) => {
  const b = Buffer.from(body, "latin1");
  const h = Buffer.alloc(4); h[0] = 0xff; h[1] = marker; h.writeUInt16BE(b.length + 2, 2);
  return Buffer.concat([h, b]);
};

test("JPEG: EXIF (with GPS), XMP and comments go; JFIF, ICC and image data stay", () => {
  const jpg = Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    seg(0xe0, "JFIF\0keep"),
    seg(0xe1, "Exif\0\0GPS 28.61N 77.20E"),
    seg(0xe1, "http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>"),
    seg(0xe2, "ICC_PROFILE\0colours"),
    seg(0xfe, "secret comment"),
    seg(0xdb, "quant"),
    Buffer.from([0xff, 0xda, 0x00, 0x04, 0x01, 0x02, 0xaa, 0xbb, 0xff, 0xd9]),
  ]);
  const out = stripMeta(jpg).toString("latin1");
  assert.ok(!out.includes("GPS"));
  assert.ok(!out.includes("xmpmeta"));
  assert.ok(!out.includes("secret"));
  assert.ok(out.includes("JFIF") && out.includes("ICC_PROFILE") && out.includes("quant"));
  assert.ok(out.endsWith("\xaa\xbb\xff\xd9"));
});

test("PNG: text and eXIf chunks go, image chunks stay", () => {
  const chunk = (type: string, data: string) => {
    const d = Buffer.from(data, "latin1"); const h = Buffer.alloc(8); h.writeUInt32BE(d.length, 0); h.write(type, 4, "latin1");
    return Buffer.concat([h, d, Buffer.alloc(4)]);
  };
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const png = Buffer.concat([sig, chunk("IHDR", "hdr"), chunk("tEXt", "Location\0home"), chunk("eXIf", "GPS"), chunk("IDAT", "pix"), chunk("IEND", "")]);
  const out = stripMeta(png).toString("latin1");
  assert.ok(!out.includes("home") && !out.includes("GPS"));
  assert.ok(out.includes("IHDR") && out.includes("IDAT") && out.includes("IEND"));
});

test("WebP: EXIF chunk goes and the file size is fixed", () => {
  const chunk = (type: string, data: string) => {
    const d = Buffer.from(data, "latin1"); const h = Buffer.alloc(8); h.write(type, 0, "latin1"); h.writeUInt32LE(d.length, 4);
    return Buffer.concat([h, d, d.length & 1 ? Buffer.alloc(1) : Buffer.alloc(0)]);
  };
  const body = Buffer.concat([chunk("VP8X", "\x0c\0\0\0\0\0\0\0\0\0"), chunk("VP8 ", "pixels"), chunk("EXIF", "GPS!")]);
  const head = Buffer.alloc(12); head.write("RIFF", 0, "latin1"); head.writeUInt32LE(body.length + 4, 4); head.write("WEBP", 8, "latin1");
  const out = stripMeta(Buffer.concat([head, body]));
  assert.ok(!out.toString("latin1").includes("GPS"));
  assert.equal(out.readUInt32LE(4), out.length - 8);
  assert.equal(out[20]! & 0x0c, 0, "EXIF and XMP flags cleared");
});

test("anything else is returned unchanged", () => {
  const b = Buffer.from("not an image");
  assert.equal(stripMeta(b), b);
});
