// The two fixed link previews (WhatsApp, Facebook, X): the drawing, the name and one line in the site's
// heading font. Written as JPEG files Next serves as they are, because WhatsApp skips previews that are too
// heavy and a PNG of these drawings is over 800 KB. English only: the renderer cannot shape Hindi letters.
//   node scripts/art/share.mjs   (after `build.mjs share`)
// A shared profile's preview is drawn on request instead: app/p/[id]/opengraph-image.tsx.
import { createElement as h } from "react";
import { readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import og from "next/og.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pub = (...p) => readFile(join(root, "public", ...p));
const uri = (type, b) => `data:image/${type};base64,${b.toString("base64")}`;
const emblem = uri("png", await pub("brand", "emblem.png"));
const fonts = [
  { name: "Heading", data: await pub("fonts", "fraunces-latin-600-normal.woff"), weight: 600, style: "normal" },
  { name: "Text", data: await pub("fonts", "noto-sans-latin-400-normal.woff"), weight: 400, style: "normal" },
];
const box = (style, ...kids) => h("div", { style: { display: "flex", ...style } }, ...kids);
const img = (src, width, height, style) => h("img", { src, width, height, style: { width, height, ...style } });
const name = () => box({ alignItems: "center", gap: 18 },
  box({ alignItems: "center", justifyContent: "center", width: 76, height: 76, borderRadius: 20, background: "#ffffff" }, img(emblem, 62, 53)),
  box({ fontFamily: "Heading", fontSize: 40, color: "#fff4e2" }, "PremSetu"));
const lines = (size, top, a, b) => box({ flexDirection: "column", fontFamily: "Heading", fontSize: size, lineHeight: 1.05, letterSpacing: -1.6, marginTop: top },
  h("span", null, a), h("span", { style: { color: "#f6c878" } }, b));

const SHARES = [
  { file: "app/opengraph-image", scene: "share-evening", alt: "PremSetu: two families meeting on a garlanded bridge at evening",
    words: [
      box({ position: "absolute", top: 0, left: 0, width: 760, height: 460, background: "radial-gradient(circle at 20% 25%, rgba(26,14,20,0.72) 0%, rgba(26,14,20,0) 70%)" }),
      box({ flexDirection: "column", position: "absolute", top: 48, left: 56 }, name(), lines(70, 26, "Two families,", "one bridge.")),
    ] },
  { file: "app/guna-milan/opengraph-image", scene: "share-guna", alt: "Free Guna Milan on PremSetu",
    words: [box({ flexDirection: "column", justifyContent: "center", position: "absolute", top: 0, left: 600, width: 560, height: 630 },
      name(), lines(88, 34, "Guna Milan,", "free."),
      box({ fontSize: 34, lineHeight: 1.35, color: "#e9d9e6", marginTop: 26 }, "Two dates of birth, a score out of 36. Worked out on your phone."))] },
];

for (const s of SHARES) {
  const back = img(uri("jpeg", await pub("art", "scenes", `${s.scene}.jpg`)), 1200, 630, { position: "absolute", top: 0, left: 0 });
  const res = new og.ImageResponse(box({ width: "100%", height: "100%", position: "relative", fontFamily: "Text", color: "#fff4e2" }, back, ...s.words), { width: 1200, height: 630, fonts });
  const file = join(root, `${s.file}.jpg`);
  await sharp(Buffer.from(await res.arrayBuffer())).jpeg({ quality: 84, mozjpeg: true }).toFile(file);
  await writeFile(join(root, `${s.file}.alt.txt`), s.alt + "\n");
  console.log(s.file, Math.round((await stat(file)).size / 1024) + " KB");
}
