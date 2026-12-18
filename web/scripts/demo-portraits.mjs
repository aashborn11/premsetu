// Draws the illustrated portraits used as the demo's sample-profile photos and writes them to
// supabase/demo-photos/<id>.webp (960×1200, 4:5 like member photos).
//   node scripts/demo-portraits.mjs
// They are illustrations on purpose: the demo's people are fictional, so they never get a real
// person's face. Only the demo uses them (supabase/demo-seed.sql + lib/photos.ts).
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "supabase", "demo-photos");

const SKIN = {
  a: { base: "#c98d66", shade: "#a8704d", lip: "#9a5545" },
  b: { base: "#b57a52", shade: "#93603e", lip: "#87493b" },
  c: { base: "#9c6440", shade: "#7d4d30", lip: "#713c30" },
  d: { base: "#d6a07a", shade: "#b9805c", lip: "#a85e4f" },
  e: { base: "#86553a", shade: "#6a412b", lip: "#5f3227" },
};

// Simple, deterministic wobble so lines look drawn, not machine-perfect.
function rng(seed) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function portrait(p) {
  const r = rng(p.id);
  const sk = SKIN[p.skin];
  const j = (n) => (r() - 0.5) * n;
  const hair = p.hairColor ?? "#1f1512";
  const parts = [];
  const defs = `
  <defs>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${Math.floor(r() * 99)}" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
    <clipPath id="frame"><rect width="400" height="500"/></clipPath>
  </defs>`;

  // Background and a jharokha-style arch behind the head.
  parts.push(`<rect width="400" height="500" fill="${p.bg}"/>`);
  parts.push(`<path d="M70 500 V210 C70 120 130 62 200 62 C270 62 330 120 330 210 V500 Z" fill="${p.arch}"/>`);
  parts.push(`<path d="M86 500 V214 C86 132 140 78 200 78 C260 78 314 132 314 214 V500" fill="none" stroke="${p.archLine}" stroke-width="2" opacity="0.55"/>`);

  // Hair behind the head.
  if (p.hairBack === "long") parts.push(`<path d="M128 220 C118 300 120 370 112 420 L288 420 C280 370 282 300 272 220 C268 160 238 142 200 142 C162 142 132 160 128 220 Z" fill="${hair}"/>`);
  if (p.hairBack === "shoulder") parts.push(`<path d="M128 220 C120 280 118 330 126 362 L274 362 C282 330 280 280 272 220 C266 160 238 142 200 142 C162 142 134 160 128 220 Z" fill="${hair}"/>`);
  if (p.hairBack === "braid") parts.push(`<path d="M246 280 C262 320 262 360 252 400" stroke="${hair}" stroke-width="26" fill="none" stroke-linecap="round"/>`);
  if (p.hairBack === "bun") parts.push(`<circle cx="${200 + j(6)}" cy="150" r="30" fill="${hair}"/>`);
  if (p.hijab) parts.push(`<path d="M112 470 C108 380 112 300 124 230 C134 160 166 132 200 132 C234 132 266 160 276 230 C288 300 292 380 288 470 Z" fill="${p.hijab}"/>`);

  // Body / clothes.
  parts.push(`<path d="M34 500 C44 424 104 390 158 380 L242 380 C296 390 356 424 366 500 Z" fill="${p.cloth}"/>`);
  // Neck.
  parts.push(`<path d="M172 300 L172 372 C184 392 216 392 228 372 L228 300 Z" fill="${sk.base}"/>`);
  parts.push(`<path d="M172 318 C186 336 214 336 228 318 L228 300 L172 300 Z" fill="${sk.shade}" opacity="0.7"/>`);

  // A hijab wraps under the chin and over the shoulders (the face is drawn on top of it).
  if (p.hijab) {
    parts.push(`<path d="M128 240 C126 300 136 350 160 380 C130 396 112 420 104 460 L296 460 C288 420 270 396 240 380 C264 350 274 300 272 240 Z" fill="${p.hijab}"/>`);
    parts.push(`<path d="M150 300 C162 352 184 372 200 376 C216 372 238 352 250 300" fill="none" stroke="${p.hijabFold}" stroke-width="4" stroke-linecap="round"/>`);
  }

  // Necklines.
  if (p.neck === "kurta") {
    parts.push(`<path d="M170 372 C182 392 218 392 230 372 L236 384 C220 404 180 404 164 384 Z" fill="${p.trim}"/>`);
    parts.push(`<line x1="200" y1="396" x2="200" y2="470" stroke="${p.trim}" stroke-width="3"/>`);
    for (const y of [412, 432, 452]) parts.push(`<circle cx="200" cy="${y}" r="3.2" fill="${p.trim}"/>`);
  }
  if (p.neck === "shirt") {
    parts.push(`<path d="M172 370 L200 420 L228 370 L248 384 L214 440 L200 422 L186 440 L152 384 Z" fill="${p.trim}"/>`);
    parts.push(`<path d="M186 380 L200 420 L214 380 Z" fill="${sk.base}"/>`);
  }
  if (p.neck === "polo") {
    parts.push(`<path d="M168 374 L200 396 L232 374 L246 388 L200 412 L154 388 Z" fill="${p.trim}"/>`);
    parts.push(`<line x1="200" y1="406" x2="200" y2="446" stroke="${p.trim}" stroke-width="3"/>`);
  }
  if (p.neck === "round") parts.push(`<path d="M168 376 C180 400 220 400 232 376" fill="none" stroke="${p.trim}" stroke-width="7" stroke-linecap="round"/>`);
  if (p.pallu) {
    // Saree pallu or dupatta over the left shoulder, with its border.
    parts.push(`<path d="M232 380 C262 386 300 400 330 430 L366 500 L262 500 C252 460 240 420 222 392 Z" fill="${p.pallu}"/>`);
    parts.push(`<path d="M244 382 C276 392 308 410 334 440 L360 500" fill="none" stroke="${p.border}" stroke-width="9"/>`);
    parts.push(`<path d="M244 382 C276 392 308 410 334 440 L360 500" fill="none" stroke="${p.borderDot ?? p.pallu}" stroke-width="2" stroke-dasharray="3 7"/>`);
  }

  // Ears.
  parts.push(`<ellipse cx="135" cy="${248 + j(2)}" rx="11" ry="17" fill="${sk.shade}"/>`);
  parts.push(`<ellipse cx="265" cy="${248 + j(2)}" rx="11" ry="17" fill="${sk.shade}"/>`);
  if (p.earrings === "jhumka") for (const x of [133, 267]) {
    parts.push(`<circle cx="${x}" cy="268" r="4" fill="#c9962e"/>`);
    parts.push(`<path d="M${x - 8} 284 Q${x} 268 ${x + 8} 284 Z" fill="#c9962e"/><circle cx="${x}" cy="288" r="2.4" fill="#c9962e"/>`);
  }
  if (p.earrings === "stud") for (const x of [133, 267]) parts.push(`<circle cx="${x}" cy="262" r="4" fill="#e7c766"/>`);

  // Head.
  parts.push(`<path d="M134 230 C134 168 164 150 200 150 C236 150 266 168 266 230 C266 286 238 322 200 322 C162 322 134 286 134 230 Z" fill="${sk.base}"/>`);

  // Beard / facial hair.
  if (p.beard === "full") parts.push(`<path d="M138 246 C140 300 168 336 200 338 C232 336 260 300 262 246 C252 278 234 292 200 292 C166 292 148 278 138 246 Z" fill="${hair}"/>`);
  if (p.beard === "short") parts.push(`<path d="M142 256 C148 300 172 326 200 328 C228 326 252 300 258 256 C248 282 230 296 200 296 C170 296 152 282 142 256 Z" fill="${hair}" opacity="0.88"/>`);
  if (p.beard === "stubble") parts.push(`<path d="M146 262 C152 302 174 322 200 324 C226 322 248 302 254 262 C244 286 228 298 200 298 C172 298 156 286 146 262 Z" fill="${hair}" opacity="0.28"/>`);

  // Hair on top (in front of the head).
  const top = {
    short: `M134 222 C130 166 160 140 202 140 C244 140 272 166 266 222 C258 196 246 182 226 176 C200 186 168 186 150 180 C140 192 136 206 134 222 Z`,
    side: `M134 226 C128 168 158 138 204 138 C246 138 274 168 266 226 C262 200 252 184 236 178 C212 172 178 170 160 184 C146 194 138 210 134 226 Z`,
    wavy: `M132 230 C124 172 150 136 198 134 C252 132 280 170 268 232 C266 204 254 188 240 182 C228 192 214 184 206 176 C190 188 170 186 158 180 C144 192 136 210 132 230 Z`,
    parted: `M130 260 C122 180 152 140 200 140 C248 140 278 180 270 260 C264 214 252 184 222 168 C216 164 206 160 200 160 C194 160 184 164 178 168 C148 184 136 214 130 260 Z`,
    bob: `M128 290 C116 190 150 138 200 138 C250 138 284 190 272 290 C266 240 260 206 236 186 C214 190 186 190 164 186 C140 206 134 240 128 290 Z`,
  }[p.hairTop];
  if (top && !p.hijab && !p.turban) parts.push(`<path d="${top}" fill="${hair}"/>`);
  if (p.flowers) for (let i = 0; i < 7; i++) parts.push(`<circle cx="${252 + i * 2.2}" cy="${196 + i * 13}" r="5.2" fill="#fbf7ee" stroke="#e9e1cf" stroke-width="1"/>`);

  // Turban (patka style) and hijab front.
  if (p.turban) {
    parts.push(`<path d="M130 214 C124 146 160 112 200 110 C240 112 276 146 270 214 C250 190 226 182 200 182 C174 182 150 190 130 214 Z" fill="${p.turban}"/>`);
    parts.push(`<path d="M138 196 C160 160 196 140 246 142" fill="none" stroke="${p.turbanFold}" stroke-width="6" stroke-linecap="round"/>`);
    parts.push(`<path d="M150 176 C172 148 206 134 252 150" fill="none" stroke="${p.turbanFold}" stroke-width="5" stroke-linecap="round" opacity="0.8"/>`);
    parts.push(`<path d="M186 182 L200 162 L214 182 Z" fill="${p.turbanFold}"/>`);
  }
  if (p.hijab) parts.push(`<path d="M126 250 C122 176 156 140 200 140 C244 140 278 176 274 250 C268 214 252 186 200 182 C148 186 132 214 126 250 Z" fill="${p.hijab}"/><path d="M130 256 C136 210 160 188 200 186" fill="none" stroke="${p.hijabFold}" stroke-width="4"/>`);

  // Face.
  const ey = 240 + j(3);
  const brow = hair;
  parts.push(`<path d="M${160 + j(3)} ${ey - 16} Q172 ${ey - 22} ${184} ${ey - 16}" stroke="${brow}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
  parts.push(`<path d="M${216} ${ey - 16} Q228 ${ey - 22} ${240 + j(3)} ${ey - 16}" stroke="${brow}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
  if (p.eyes === "closed") {
    parts.push(`<path d="M163 ${ey} Q172 ${ey + 6} 181 ${ey}" stroke="#2a1a14" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="M219 ${ey} Q228 ${ey + 6} 237 ${ey}" stroke="#2a1a14" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
  } else {
    parts.push(`<ellipse cx="172" cy="${ey}" rx="5" ry="5.6" fill="#24160f"/><ellipse cx="228" cy="${ey}" rx="5" ry="5.6" fill="#24160f"/>`);
    parts.push(`<circle cx="174" cy="${ey - 2}" r="1.5" fill="#fff" opacity="0.8"/><circle cx="230" cy="${ey - 2}" r="1.5" fill="#fff" opacity="0.8"/>`);
  }
  if (p.glasses) {
    parts.push(`<rect x="152" y="${ey - 15}" width="40" height="30" rx="12" fill="#ffffff" fill-opacity="0.12" stroke="${p.glasses}" stroke-width="3.5"/>`);
    parts.push(`<rect x="208" y="${ey - 15}" width="40" height="30" rx="12" fill="#ffffff" fill-opacity="0.12" stroke="${p.glasses}" stroke-width="3.5"/>`);
    parts.push(`<path d="M192 ${ey - 3} Q200 ${ey - 8} 208 ${ey - 3}" stroke="${p.glasses}" stroke-width="3" fill="none"/>`);
  }
  // Nose and mouth.
  parts.push(`<path d="M200 ${ey + 8} C197 ${ey + 22} 194 ${ey + 30} 198 ${ey + 34} C201 ${ey + 36} 205 ${ey + 34} 207 ${ey + 32}" stroke="${sk.shade}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
  if (p.nosepin) parts.push(`<circle cx="210" cy="${ey + 30}" r="2.6" fill="#f1d27a"/>`);
  if (p.moustache) parts.push(`<path d="M180 ${ey + 46} C188 ${ey + 38} 196 ${ey + 40} 200 ${ey + 43} C204 ${ey + 40} 212 ${ey + 38} 220 ${ey + 46} C212 ${ey + 47} 206 ${ey + 46} 200 ${ey + 47} C194 ${ey + 46} 188 ${ey + 47} 180 ${ey + 46} Z" fill="${hair}"/>`);
  const smile = p.smile ?? 6;
  parts.push(`<path d="M184 ${ey + 52} Q200 ${ey + 52 + smile} 216 ${ey + 52}" stroke="${sk.lip}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  // Soft cheeks.
  parts.push(`<ellipse cx="162" cy="${ey + 30}" rx="13" ry="8" fill="#e0715f" opacity="0.16"/><ellipse cx="238" cy="${ey + 30}" rx="13" ry="8" fill="#e0715f" opacity="0.16"/>`);
  if (p.bindi) parts.push(`<circle cx="200" cy="${ey - 30}" r="${p.bindi === "big" ? 5 : 3.4}" fill="#b3122e"/>`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="960" height="1200">${defs}
  <g clip-path="url(#frame)">${parts.join("\n")}<rect width="400" height="500" filter="url(#grain)" fill="#000"/></g></svg>`;
  return svg;
}

// One entry per seeded sample person (ids from supabase/seed.sql). Fictional people.
const PEOPLE = [
  { id: "00000000-0000-4000-8000-000000001001", skin: "a", bg: "#b7c4a8", arch: "#cfd8c2", archLine: "#8e9e7c", cloth: "#4f6d8f", trim: "#3d5675", neck: "shirt", hairTop: "side", beard: "stubble", glasses: "#2b2420" },
  { id: "00000000-0000-4000-8000-000000001002", skin: "b", bg: "#d49a7a", arch: "#e6bea4", archLine: "#b5755a", cloth: "#d9a43a", trim: "#a8771c", neck: "kurta", hairTop: "short", moustache: true, smile: 8 },
  { id: "00000000-0000-4000-8000-000000001003", skin: "a", bg: "#e9cf86", arch: "#f2e0ad", archLine: "#c4a85c", cloth: "#6f6a66", trim: "#55504c", neck: "shirt", beard: "full", turban: "#27365e", turbanFold: "#3a4c7c", smile: 5 },
  { id: "00000000-0000-4000-8000-000000001004", skin: "d", bg: "#86b3ae", arch: "#a9cbc6", archLine: "#5f918b", cloth: "#f1ece2", trim: "#d8d0c2", neck: "shirt", hairTop: "short", beard: "short", smile: 5 },
  { id: "00000000-0000-4000-8000-000000001005", skin: "c", bg: "#dcc6a2", arch: "#ebdcc2", archLine: "#b49a70", cloth: "#6b7449", trim: "#555d39", neck: "shirt", hairTop: "wavy", moustache: true, glasses: "#5a3b22", smile: 7 },
  { id: "00000000-0000-4000-8000-000000001006", skin: "a", bg: "#c3b6d8", arch: "#d8cfe6", archLine: "#9a8ab6", cloth: "#2f6e63", trim: "#245950", neck: "polo", hairTop: "short", smile: 8 },
  { id: "00000000-0000-4000-8000-000000002001", skin: "d", bg: "#efb99a", arch: "#f6d3be", archLine: "#d0906e", cloth: "#b8325e", trim: "#8f2347", neck: "round", hairBack: "long", hairTop: "parted", bindi: "small", earrings: "stud", pallu: "#e6c35c", border: "#b8325e", borderDot: "#f3dc8e", smile: 8 },
  { id: "00000000-0000-4000-8000-000000002002", skin: "c", bg: "#e2b65a", arch: "#eed08e", archLine: "#bf913a", cloth: "#2f7a52", trim: "#c9962e", neck: "round", hairBack: "braid", hairTop: "parted", flowers: true, bindi: "big", earrings: "jhumka", nosepin: true, pallu: "#2f7a52", border: "#c9962e", eyes: "closed", smile: 9 },
  { id: "00000000-0000-4000-8000-000000002003", skin: "b", bg: "#7fa9bd", arch: "#a6c4d3", archLine: "#5a879d", cloth: "#f3ead6", trim: "#c9a24a", neck: "round", hairBack: "shoulder", hairTop: "parted", bindi: "small", earrings: "stud", pallu: "#f3ead6", border: "#c9a24a", smile: 10 },
  { id: "00000000-0000-4000-8000-000000002004", skin: "a", bg: "#c99aa8", arch: "#dfbcc6", archLine: "#a8768a", cloth: "#7a2f4f", trim: "#5e223c", neck: "round", hairBack: "bun", hairTop: "parted", earrings: "jhumka", pallu: "#e7893a", border: "#d6406a", borderDot: "#f6d36a", smile: 7 },
  { id: "00000000-0000-4000-8000-000000002005", skin: "d", bg: "#a9b89a", arch: "#c6d1bb", archLine: "#829473", cloth: "#5d5a7a", trim: "#484661", neck: "none", hijab: "#c98a8c", hijabFold: "#b07274", glasses: "#3a2c28", smile: 7 },
  { id: "00000000-0000-4000-8000-000000002006", skin: "b", bg: "#d8a44c", arch: "#e8c584", archLine: "#b8842c", cloth: "#2d4a7a", trim: "#1f3560", neck: "round", hairBack: "shoulder", hairTop: "bob", glasses: "#2a2220", pallu: "#2d4a7a", border: "#e6dcc8", smile: 5 },
];

await mkdir(out, { recursive: true });
for (const p of PEOPLE) {
  const svg = portrait(p);
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(join(out, `${p.id}.webp`));
  if (process.argv.includes("--svg")) await sharp(Buffer.from(svg)).png().toFile(join(out, `${p.id}.png`));
}
console.log(`Wrote ${PEOPLE.length} portraits to ${out}`);
