// Draws every PremSetu illustration and writes it to public/art/scenes/*.webp (sizes the pages ask for).
//   node scripts/art/build.mjs            all of them
//   node scripts/art/build.mjs home empty only the ones whose name starts with these words
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { scene } from "./scene.mjs";
import { V, M, astrologer, toranTile } from "./vignettes.mjs";
import { PEOPLE, portraitSvg } from "./portraits.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "public", "art", "scenes");
await mkdir(out, { recursive: true });
await mkdir(join(out, "..", "mail"), { recursive: true });

/** name → [svg text, webp quality] */
// a finished drawing placed inside a bigger one
const inset = (svg, x, y, w, h) => svg.replace(/^<svg [^>]*viewBox="([^"]+)"[^>]*>/, (_, v) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${v}">`);
const sheet = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">${inner}</svg>`;
const NIGHT = `<defs><radialGradient id="nightsky" cx="0.22" cy="0.5" r="0.9"><stop offset="0" stop-color="#5a2f5c"/><stop offset="0.55" stop-color="#331c3f"/><stop offset="1" stop-color="#1c1129"/></radialGradient></defs><rect width="1200" height="630" fill="url(#nightsky)"/>${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 197) % 1200}" cy="${(i * 113) % 630}" r="${0.8 + (i % 4) * 0.6}" fill="#ffeccb" opacity="${0.25 + (i % 5) * 0.12}"/>`).join("")}`;

const JOBS = {
  "home-wide-dawn": () => [scene({ light: "dawn", box: [-1200, -760, 2400, 1100], width: 2000 }), 80],
  "home-wide-evening": () => [scene({ light: "evening", box: [-1200, -760, 2400, 1100], width: 2000 }), 78],
  "home-phone-dawn": () => [scene({ light: "dawn", box: [-345, -640, 690, 890], width: 900, tight: true }), 80],
  "home-phone-evening": () => [scene({ light: "evening", box: [-345, -640, 690, 890], width: 900, tight: true }), 78],
  ...Object.fromEntries(["register", "verify", "shortlist", "meet", "rishta"].map((k) => [`step-${k}`, () => [V[k](), 82]])),
  "closing-evening": () => [V.evening(), 82],
  ...Object.fromEntries(Object.keys(M).map((k) => [`mark-${k}`, () => [M[k](), 84]])),
  // the two of them close up, for the moment both have said yes
  "match-night": () => [scene({ light: "evening", box: [-400, -520, 800, 480], width: 1200 }), 80],
  astrologer: () => [astrologer(), 84],
  // link previews (app/**/opengraph-image.tsx draws the words over these; they must be JPEG)
  "share-evening": () => [scene({ light: "evening", box: [-800, -650, 1120, 588], width: 1200 }), 84, "jpg"],
  "share-guna": () => [sheet(NIGHT + inset(M.guna(), 56, 75, 480, 480)), 86, "jpg"],
  "share-card": () => [sheet(`<rect width="1200" height="630" fill="#fff6ea"/>` + [0, 1, 2, 3].map((i) => inset(toranTile(), i * 336 - 72, 0, 336, 96)).join("")), 88, "jpg"],
  toran: () => [toranTile(), 88],
  // pictures for the emails (public/art/mail): PNG, because some mail apps do not show WebP
  "mail/garland": () => [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1008 96" width="1040" height="99"><rect width="1008" height="96" fill="#fff6ea"/>${[0, 1, 2].map((i) => inset(toranTile(), i * 336, 0, 336, 96)).join("")}</svg>`, 80, "png"],
  ...Object.fromEntries(["letter", "match", "checked", "papers", "bell", "key", "private", "gold", "silver"].map((k) => [`mail/mark-${k}`, () => [M[k](), 80, "png", 168]])),
};

const want = process.argv.slice(2);
for (const [name, make] of Object.entries(JOBS)) {
  if (want.length && !want.some((w) => name.startsWith(w))) continue;
  const [svg, quality, type = "webp", width] = make();
  const file = name.startsWith("mail/") ? join(out, "..", `${name}.${type}`) : join(out, `${name}.${type}`);
  const pic = sharp(Buffer.from(svg), { unlimited: true }).resize(width);
  await (type === "png" ? pic.png({ palette: true, quality, effort: 10 }) : type === "jpg" ? pic.jpeg({ quality, mozjpeg: true }) : pic.webp({ quality, effort: 6, smartSubsample: true })).toFile(file);
  console.log(name, Math.round((await stat(file)).size / 1024) + " KB");
}

// The sample people: big for their demo profiles (served through the photo rules), small for the pages.
if (!want.length || want.includes("people")) {
  const root = join(out, "..", "..", "..");
  await Promise.all(PEOPLE.map(async (p, i) => {
    const png = await sharp(Buffer.from(portraitSvg(p, i)), { unlimited: true }).png().toBuffer();
    await sharp(png).webp({ quality: 82, effort: 6 }).toFile(join(root, "supabase", "demo-photos", `${p.id}.webp`));
    if (p.small !== false) await sharp(png).resize(480).webp({ quality: 82, effort: 6 }).toFile(join(root, "public", "art", `${p.file}.webp`));
  }));
  console.log(`${PEOPLE.length} portraits`);
}
