// Draws every PremSetu illustration and writes it to public/art/scenes/*.webp (sizes the pages ask for).
//   node scripts/art/build.mjs            all of them
//   node scripts/art/build.mjs home empty only the ones whose name starts with these words
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { scene } from "./scene.mjs";
import { V, M, toranTile } from "./vignettes.mjs";
import { PEOPLE, portraitSvg } from "./portraits.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public", "art", "scenes");
await mkdir(out, { recursive: true });

/** name → [svg text, webp quality] */
const JOBS = {
  "home-wide-dawn": () => [scene({ light: "dawn", box: [-1200, -760, 2400, 1100], width: 2000 }), 80],
  "home-wide-evening": () => [scene({ light: "evening", box: [-1200, -760, 2400, 1100], width: 2000 }), 78],
  "home-phone-dawn": () => [scene({ light: "dawn", box: [-345, -640, 690, 890], width: 900, tight: true }), 80],
  "home-phone-evening": () => [scene({ light: "evening", box: [-345, -640, 690, 890], width: 900, tight: true }), 78],
  ...Object.fromEntries(["register", "verify", "shortlist", "meet", "rishta"].map((k) => [`step-${k}`, () => [V[k](), 82]])),
  "closing-evening": () => [V.evening(), 82],
  ...Object.fromEntries(Object.keys(M).map((k) => [`mark-${k}`, () => [M[k](), 84]])),
  toran: () => [toranTile(), 88],
};

const want = process.argv.slice(2);
for (const [name, make] of Object.entries(JOBS)) {
  if (want.length && !want.some((w) => name.startsWith(w))) continue;
  const [svg, quality] = make();
  const file = join(out, `${name}.webp`);
  await sharp(Buffer.from(svg), { unlimited: true }).webp({ quality, effort: 6, smartSubsample: true }).toFile(file);
  console.log(name, Math.round((await stat(file)).size / 1024) + " KB");
}

// The sample people: big for their demo profiles (served through the photo rules), small for the pages.
if (!want.length || want.includes("people")) {
  const root = join(out, "..", "..", "..");
  await Promise.all(PEOPLE.map(async (p, i) => {
    const png = await sharp(Buffer.from(portraitSvg(p, i)), { unlimited: true }).png().toBuffer();
    await sharp(png).webp({ quality: 82, effort: 6 }).toFile(join(root, "supabase", "demo-photos", `${p.id}.webp`));
    await sharp(png).resize(480).webp({ quality: 82, effort: 6 }).toFile(join(root, "public", "art", `${p.file}.webp`));
  }));
  console.log(`${PEOPLE.length} portraits`);
}
