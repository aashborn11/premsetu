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

// Colour helpers: mix two #rrggbb colours (t = 0 gives a, 1 gives b).
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const light = (c, t) => mix(c, "#ffffff", t);
const dark = (c, t) => mix(c, "#000000", t);

// Painted style (Dec 21): light from the upper left, soft gradients and blurred shading
// on face, hair and clothes, almond eyes and full lips, a blurred background. Still an
// illustration on purpose: the sample people are fictional.
function portrait(p) {
  const r = rng(p.id);
  const sk = SKIN[p.skin];
  const j = (n) => (r() - 0.5) * n;
  const hair = p.hairColor ?? "#1f1512";
  const woman = p.id.slice(-4).startsWith("2");
  const head = "M134 230 C134 168 164 150 200 150 C236 150 266 168 266 230 C266 286 238 322 200 322 C162 322 134 286 134 230 Z";
  const tops = {
    short: `M134 222 C130 166 160 140 202 140 C244 140 272 166 266 222 C258 196 246 182 226 176 C200 186 168 186 150 180 C140 192 136 206 134 222 Z`,
    side: `M134 226 C128 168 158 138 204 138 C246 138 274 168 266 226 C262 200 252 184 236 178 C212 172 178 170 160 184 C146 194 138 210 134 226 Z`,
    wavy: `M132 230 C124 172 150 136 198 134 C252 132 280 170 268 232 C266 204 254 188 240 182 C228 192 214 184 206 176 C190 188 170 186 158 180 C144 192 136 210 132 230 Z`,
    parted: `M130 260 C122 180 152 140 200 140 C248 140 278 180 270 260 C264 214 252 184 222 168 C216 164 206 160 200 160 C194 160 184 164 178 168 C148 184 136 214 130 260 Z`,
    bob: `M128 290 C116 190 150 138 200 138 C250 138 284 190 272 290 C266 240 260 206 236 186 C214 190 186 190 164 186 C140 206 134 240 128 290 Z`,
  };
  const top = tops[p.hairTop];
  const ey = 240 + j(3);

  const defs = `
  <defs>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${Math.floor(r() * 99)}" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="b2"><feGaussianBlur stdDeviation="2"/></filter>
    <filter id="b5"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="b10"><feGaussianBlur stdDeviation="10"/></filter>
    <filter id="b24"><feGaussianBlur stdDeviation="24"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="0.6"/></filter>
    <radialGradient id="bg" cx="38%" cy="30%" r="85%">
      <stop offset="0" stop-color="${light(p.bg, 0.35)}"/><stop offset="0.55" stop-color="${p.bg}"/><stop offset="1" stop-color="${dark(p.bg, 0.22)}"/>
    </radialGradient>
    <radialGradient id="face" cx="40%" cy="36%" r="70%">
      <stop offset="0" stop-color="${light(sk.base, 0.16)}"/><stop offset="0.55" stop-color="${sk.base}"/><stop offset="1" stop-color="${sk.shade}"/>
    </radialGradient>
    <linearGradient id="neck" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${sk.base}"/><stop offset="1" stop-color="${sk.shade}"/>
    </linearGradient>
    <linearGradient id="hair" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="${light(hair, 0.16)}"/><stop offset="0.5" stop-color="${hair}"/><stop offset="1" stop-color="${dark(hair, 0.25)}"/>
    </linearGradient>
    <radialGradient id="scarf" cx="38%" cy="30%" r="80%">
      <stop offset="0" stop-color="${light(p.hijab ?? "#888888", 0.18)}"/><stop offset="0.55" stop-color="${p.hijab ?? "#888888"}"/><stop offset="1" stop-color="${dark(p.hijab ?? "#888888", 0.28)}"/>
    </radialGradient>
    <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${light(p.cloth, 0.14)}"/><stop offset="0.6" stop-color="${p.cloth}"/><stop offset="1" stop-color="${dark(p.cloth, 0.3)}"/>
    </linearGradient>
    <radialGradient id="iris" cx="45%" cy="40%" r="60%">
      <stop offset="0" stop-color="#6a4128"/><stop offset="0.7" stop-color="#3b2216"/><stop offset="1" stop-color="#1c100a"/>
    </radialGradient>
    <clipPath id="frame"><rect width="400" height="500"/></clipPath>
    <clipPath id="headClip"><path d="${head}"/></clipPath>
    ${top ? `<clipPath id="topClip"><path d="${top}"/></clipPath>` : ""}
    <clipPath id="eyeL"><path d="M157 ${ey} Q172 ${ey - 13} 187 ${ey} Q172 ${ey + 10} 157 ${ey} Z"/></clipPath>
    <clipPath id="eyeR"><path d="M213 ${ey} Q228 ${ey - 13} 243 ${ey} Q228 ${ey + 10} 213 ${ey} Z"/></clipPath>
  </defs>`;

  const parts = [];
  // Background: soft light, a blurred arch and a few out-of-focus lights.
  parts.push(`<rect width="400" height="500" fill="url(#bg)"/>`);
  parts.push(`<path d="M70 500 V210 C70 120 130 62 200 62 C270 62 330 120 330 210 V500 Z" fill="${light(p.arch, 0.15)}" opacity="0.55" filter="url(#b10)"/>`);
  for (let i = 0; i < 5; i++) parts.push(`<circle cx="${40 + r() * 320}" cy="${30 + r() * 200}" r="${10 + r() * 22}" fill="#fffaf0" opacity="${0.12 + r() * 0.14}" filter="url(#b5)"/>`);
  // A shadow on the wall behind the person.
  parts.push(`<ellipse cx="226" cy="330" rx="150" ry="190" fill="${dark(p.bg, 0.45)}" opacity="0.28" filter="url(#b24)"/>`);

  // Hair behind the head.
  if (p.hairBack === "long") parts.push(`<path d="M128 220 C118 300 120 370 112 420 C150 432 250 432 288 420 C280 370 282 300 272 220 C268 160 238 142 200 142 C162 142 132 160 128 220 Z" fill="url(#hair)"/>`);
  if (p.hairBack === "shoulder") parts.push(`<path d="M128 220 C120 280 118 330 126 362 C160 372 240 372 274 362 C282 330 280 280 272 220 C266 160 238 142 200 142 C162 142 134 160 128 220 Z" fill="url(#hair)"/>`);
  if (p.hairBack === "braid") parts.push(`<path d="M246 280 C262 320 262 360 252 400" stroke="${hair}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M240 300 l16 10 M244 326 l16 8 M246 352 l14 8 M244 378 l12 8" stroke="${light(hair, 0.18)}" stroke-width="3" opacity="0.6"/>`);
  if (p.hairBack === "bun") parts.push(`<circle cx="${200 + j(6)}" cy="150" r="30" fill="url(#hair)"/>`);
  if (p.hijab) parts.push(`<path d="M116 470 C112 380 116 300 128 232 C138 164 168 136 200 136 C232 136 262 164 272 232 C284 300 288 380 284 470 Z" fill="url(#scarf)"/>`);

  // Body / clothes, with folds and a shadow under the chin.
  parts.push(`<path d="M34 500 C44 424 104 390 158 380 L242 380 C296 390 356 424 366 500 Z" fill="url(#cloth)"/>`);
  parts.push(`<path d="M110 500 C116 460 128 430 146 412 M300 500 C292 466 280 440 262 420" stroke="${dark(p.cloth, 0.3)}" stroke-width="6" fill="none" opacity="0.35" filter="url(#b2)"/>`);
  // Neck.
  parts.push(`<path d="M172 300 L172 372 C184 392 216 392 228 372 L228 300 Z" fill="url(#neck)"/>`);
  parts.push(`<path d="M170 300 C180 340 220 340 230 300 Z" fill="${dark(sk.shade, 0.25)}" opacity="0.55" filter="url(#b5)"/>`);

  if (p.hijab) {
    parts.push(`<path d="M132 244 C130 300 140 346 162 376 C132 394 114 420 106 462 L294 462 C286 420 268 394 238 376 C260 346 270 300 268 244 Z" fill="url(#scarf)"/>`);
    parts.push(`<path d="M150 300 C162 352 184 372 200 376 C216 372 238 352 250 300" fill="none" stroke="${p.hijabFold}" stroke-width="5" stroke-linecap="round" filter="url(#b2)"/>`);
    parts.push(`<path d="M162 380 C176 404 190 430 196 462 M238 380 C226 408 214 432 208 462 M140 398 C150 420 156 440 158 462" fill="none" stroke="${p.hijabFold}" stroke-width="4" stroke-linecap="round" opacity="0.55" filter="url(#b2)"/>`);
  }

  // Necklines.
  if (p.neck === "kurta") {
    parts.push(`<path d="M170 372 C182 392 218 392 230 372 L236 384 C220 404 180 404 164 384 Z" fill="${p.trim}"/>`);
    parts.push(`<line x1="200" y1="396" x2="200" y2="470" stroke="${p.trim}" stroke-width="3"/>`);
    for (const y of [412, 432, 452]) parts.push(`<circle cx="200" cy="${y}" r="3.2" fill="${light(p.trim, 0.3)}"/>`);
  }
  if (p.neck === "shirt") {
    parts.push(`<path d="M172 370 L200 420 L228 370 L248 384 L214 440 L200 422 L186 440 L152 384 Z" fill="${p.trim}"/>`);
    parts.push(`<path d="M186 380 L200 420 L214 380 Z" fill="${sk.shade}"/>`);
  }
  if (p.neck === "polo") {
    parts.push(`<path d="M168 374 L200 396 L232 374 L246 388 L200 412 L154 388 Z" fill="${p.trim}"/>`);
    parts.push(`<line x1="200" y1="406" x2="200" y2="446" stroke="${p.trim}" stroke-width="3"/>`);
  }
  if (p.neck === "round") parts.push(`<path d="M168 376 C180 400 220 400 232 376" fill="none" stroke="${p.trim}" stroke-width="7" stroke-linecap="round"/>`);
  if (p.pallu) {
    parts.push(`<path d="M232 380 C262 386 300 400 330 430 L366 500 L262 500 C252 460 240 420 222 392 Z" fill="${p.pallu}"/>`);
    parts.push(`<path d="M240 400 C262 430 280 460 290 500" stroke="${dark(p.pallu, 0.3)}" stroke-width="7" fill="none" opacity="0.35" filter="url(#b2)"/>`);
    parts.push(`<path d="M244 382 C276 392 308 410 334 440 L360 500" fill="none" stroke="${p.border}" stroke-width="9"/>`);
    parts.push(`<path d="M244 382 C276 392 308 410 334 440 L360 500" fill="none" stroke="${p.borderDot ?? p.pallu}" stroke-width="2" stroke-dasharray="3 7"/>`);
  }

  // Ears (hidden under a headscarf).
  if (!p.hijab) parts.push(`<ellipse cx="135" cy="${248 + j(2)}" rx="11" ry="17" fill="${sk.base}"/><ellipse cx="137" cy="248" rx="5" ry="9" fill="${sk.shade}" opacity="0.7"/>`);
  if (!p.hijab) parts.push(`<ellipse cx="265" cy="${248 + j(2)}" rx="11" ry="17" fill="${sk.shade}"/><ellipse cx="263" cy="248" rx="5" ry="9" fill="${dark(sk.shade, 0.2)}" opacity="0.7"/>`);
  if (p.earrings === "jhumka") for (const x of [133, 267]) {
    parts.push(`<circle cx="${x}" cy="268" r="4" fill="#d6a63a"/>`);
    parts.push(`<path d="M${x - 8} 284 Q${x} 268 ${x + 8} 284 Z" fill="#c9962e"/><circle cx="${x}" cy="288" r="2.4" fill="#e9c35a"/><circle cx="${x - 2}" cy="276" r="1.4" fill="#fff6d0" opacity="0.8"/>`);
  }
  if (p.earrings === "stud") for (const x of [133, 267]) parts.push(`<circle cx="${x}" cy="262" r="4" fill="#e7c766"/><circle cx="${x - 1.2}" cy="260.8" r="1.4" fill="#fffbe6"/>`);

  // Head, shaded: lit from the upper left, darker along the right cheek and jaw.
  parts.push(`<path d="${head}" fill="url(#face)"/>`);
  parts.push(`<g clip-path="url(#headClip)">
    <ellipse cx="262" cy="250" rx="26" ry="70" fill="${dark(sk.shade, 0.2)}" opacity="0.45" filter="url(#b10)"/>
    <ellipse cx="200" cy="330" rx="70" ry="22" fill="${dark(sk.shade, 0.2)}" opacity="0.4" filter="url(#b10)"/>
    <ellipse cx="172" cy="${ey - 4}" rx="18" ry="10" fill="${sk.shade}" opacity="0.45" filter="url(#b5)"/>
    <ellipse cx="228" cy="${ey - 4}" rx="18" ry="10" fill="${sk.shade}" opacity="0.5" filter="url(#b5)"/>
    <ellipse cx="176" cy="196" rx="30" ry="16" fill="#fff" opacity="0.13" filter="url(#b10)"/>
    <ellipse cx="160" cy="${ey + 30}" rx="16" ry="10" fill="#e0715f" opacity="${woman ? 0.22 : 0.12}" filter="url(#b5)"/>
    <ellipse cx="240" cy="${ey + 30}" rx="16" ry="10" fill="#e0715f" opacity="${woman ? 0.18 : 0.1}" filter="url(#b5)"/>
  </g>`);

  // Facial hair.
  if (p.beard === "full") parts.push(`<path d="M138 246 C140 300 168 336 200 338 C232 336 260 300 262 246 C252 278 234 292 200 292 C166 292 148 278 138 246 Z" fill="url(#hair)" filter="url(#soft)"/>`);
  if (p.beard === "short") parts.push(`<path d="M142 256 C148 300 172 326 200 328 C228 326 252 300 258 256 C248 282 230 296 200 296 C170 296 152 282 142 256 Z" fill="${hair}" opacity="0.85" filter="url(#soft)"/>`);
  if (p.beard === "stubble") parts.push(`<path d="M146 262 C152 302 174 322 200 324 C226 322 248 302 254 262 C244 286 228 298 200 298 C172 298 156 286 146 262 Z" fill="${hair}" opacity="0.22" filter="url(#b2)"/>`);

  // Hair on top, with a sheen and a few strands.
  if (top && !p.hijab && !p.turban) {
    const strands = [];
    for (let i = 0; i < 9; i++) {
      const x = 150 + i * 12 + j(6);
      strands.push(`<path d="M${x} 140 Q${x - 18 + j(10)} 190 ${x - 30 + j(16)} 260" stroke="${light(hair, 0.28)}" stroke-width="${1.2 + r() * 1.4}" fill="none" opacity="${0.25 + r() * 0.25}"/>`);
    }
    // A soft shadow the hair casts on the forehead.
    parts.push(`<g clip-path="url(#headClip)"><path d="${top}" fill="${dark(sk.shade, 0.3)}" opacity="0.35" transform="translate(3 6)" filter="url(#b5)"/></g>`);
    parts.push(`<path d="${top}" fill="url(#hair)"/>`);
    parts.push(`<g clip-path="url(#topClip)">${strands.join("")}<ellipse cx="176" cy="160" rx="34" ry="12" fill="#fff" opacity="0.12" filter="url(#b5)"/></g>`);
  }
  if (p.flowers) for (let i = 0; i < 7; i++) parts.push(`<circle cx="${252 + i * 2.2}" cy="${196 + i * 13}" r="5.2" fill="#fbf7ee" stroke="#e2d8c2" stroke-width="1"/>`);

  if (p.turban) {
    parts.push(`<path d="M130 214 C124 146 160 112 200 110 C240 112 276 146 270 214 C250 190 226 182 200 182 C174 182 150 190 130 214 Z" fill="${p.turban}"/>`);
    parts.push(`<path d="M130 214 C124 146 160 112 200 110 C200 150 200 170 200 182 C174 182 150 190 130 214 Z" fill="#fff" opacity="0.08"/>`);
    parts.push(`<path d="M138 196 C160 160 196 140 246 142" fill="none" stroke="${p.turbanFold}" stroke-width="6" stroke-linecap="round"/>`);
    parts.push(`<path d="M150 176 C172 148 206 134 252 150" fill="none" stroke="${p.turbanFold}" stroke-width="5" stroke-linecap="round" opacity="0.8"/>`);
    parts.push(`<path d="M186 182 L200 162 L214 182 Z" fill="${p.turbanFold}"/>`);
    parts.push(`<g clip-path="url(#headClip)"><ellipse cx="200" cy="196" rx="66" ry="10" fill="${dark(sk.shade, 0.3)}" opacity="0.4" filter="url(#b5)"/></g>`);
  }
  if (p.hijab) parts.push(`<path d="M128 336 C122 178 158 142 200 142 C242 142 278 178 272 336 L256 336 C262 236 250 196 200 188 C150 196 138 236 144 336 Z" fill="url(#scarf)"/><path d="M144 336 C140 260 146 214 174 196 M256 336 C260 260 254 214 226 196" fill="none" stroke="${p.hijabFold}" stroke-width="3" opacity="0.5" filter="url(#b2)"/><path d="M130 256 C136 210 160 188 200 186" fill="none" stroke="${p.hijabFold}" stroke-width="4"/><path d="M150 170 C170 150 196 146 220 150" stroke="#fff" stroke-width="6" opacity="0.12" fill="none" filter="url(#b2)"/>`);

  // Brows: tapered, filled.
  const browC = mix(hair, sk.shade, 0.15);
  parts.push(`<path d="M${158 + j(2)} ${ey - 15} Q172 ${ey - 25} 187 ${ey - 19} Q172 ${ey - 20} ${158} ${ey - 12} Z" fill="${browC}" filter="url(#soft)"/>`);
  parts.push(`<path d="M${242 + j(2)} ${ey - 15} Q228 ${ey - 25} 213 ${ey - 19} Q228 ${ey - 20} ${242} ${ey - 12} Z" fill="${browC}" filter="url(#soft)"/>`);

  // Eyes: almond shape, iris with a highlight, upper lid line and (for women) a little wing.
  if (p.eyes === "closed") {
    parts.push(`<path d="M160 ${ey} Q172 ${ey + 7} 184 ${ey}" stroke="#2a1a14" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    parts.push(`<path d="M216 ${ey} Q228 ${ey + 7} 240 ${ey}" stroke="#2a1a14" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    for (const x of [172, 228]) parts.push(`<path d="M${x - 8} ${ey + 5} l-2 4 M${x} ${ey + 6} l0 4 M${x + 8} ${ey + 5} l2 4" stroke="#2a1a14" stroke-width="1.4"/>`);
  } else {
    for (const [x, clip] of [[172, "eyeL"], [228, "eyeR"]]) {
      parts.push(`<path d="M${x - 15} ${ey} Q${x} ${ey - 13} ${x + 15} ${ey} Q${x} ${ey + 10} ${x - 15} ${ey} Z" fill="#f4ece3"/>`);
      parts.push(`<g clip-path="url(#${clip})"><circle cx="${x + 1}" cy="${ey - 0.5}" r="8" fill="url(#iris)"/><circle cx="${x + 1}" cy="${ey - 0.5}" r="3.4" fill="#120a06"/><rect x="${x - 15}" y="${ey - 14}" width="30" height="6" fill="${sk.shade}" opacity="0.25" filter="url(#b2)"/></g>`);
      parts.push(`<circle cx="${x + 3.5}" cy="${ey - 3.5}" r="2.2" fill="#fff" opacity="0.95"/><circle cx="${x - 2}" cy="${ey + 2}" r="0.9" fill="#fff" opacity="0.5"/>`);
      parts.push(`<path d="M${x - 16} ${ey + 0.5} Q${x} ${ey - 14} ${x + 16} ${ey}" stroke="#1d120c" stroke-width="${woman ? 3.2 : 2.4}" fill="none" stroke-linecap="round"/>`);
      parts.push(`<path d="M${x - 9} ${ey + 8} Q${x} ${ey + 10.5} ${x + 9} ${ey + 8}" stroke="${dark(sk.shade, 0.1)}" stroke-width="1.2" fill="none" opacity="0.35"/>`);
    }
  }
  if (p.glasses) {
    parts.push(`<rect x="152" y="${ey - 15}" width="40" height="30" rx="12" fill="#ffffff" fill-opacity="0.1" stroke="${p.glasses}" stroke-width="3.2"/>`);
    parts.push(`<rect x="208" y="${ey - 15}" width="40" height="30" rx="12" fill="#ffffff" fill-opacity="0.1" stroke="${p.glasses}" stroke-width="3.2"/>`);
    parts.push(`<path d="M156 ${ey - 10} l10 -2" stroke="#fff" stroke-width="2" opacity="0.5"/><path d="M212 ${ey - 10} l10 -2" stroke="#fff" stroke-width="2" opacity="0.5"/>`);
    parts.push(`<path d="M192 ${ey - 3} Q200 ${ey - 8} 208 ${ey - 3}" stroke="${p.glasses}" stroke-width="3" fill="none"/>`);
  }

  // Nose: a shadow down the right side, a lit bridge, nostrils.
  parts.push(`<path d="M206 ${ey + 4} C208 ${ey + 16} 210 ${ey + 24} 212 ${ey + 30}" stroke="${dark(sk.shade, 0.15)}" stroke-width="6" fill="none" opacity="0.4" filter="url(#b2)"/>`);
  parts.push(`<path d="M197 ${ey + 6} C196 ${ey + 16} 196 ${ey + 24} 197 ${ey + 28}" stroke="#fff" stroke-width="3" fill="none" opacity="0.14" filter="url(#b2)"/>`);
  parts.push(`<path d="M190 ${ey + 30} C192 ${ey + 37} 208 ${ey + 37} 210 ${ey + 30}" stroke="${dark(sk.shade, 0.1)}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.85"/>`);
  parts.push(`<ellipse cx="195" cy="${ey + 33}" rx="2.6" ry="1.6" fill="${dark(sk.shade, 0.35)}" opacity="0.45"/><ellipse cx="205" cy="${ey + 33}" rx="2.6" ry="1.6" fill="${dark(sk.shade, 0.35)}" opacity="0.45"/>`);
  if (p.nosepin) parts.push(`<circle cx="210" cy="${ey + 30}" r="2.6" fill="#f1d27a"/><circle cx="209.4" cy="${ey + 29.3}" r="0.9" fill="#fff"/>`);
  if (p.moustache) parts.push(`<path d="M180 ${ey + 46} C188 ${ey + 38} 196 ${ey + 40} 200 ${ey + 43} C204 ${ey + 40} 212 ${ey + 38} 220 ${ey + 46} C212 ${ey + 47} 206 ${ey + 46} 200 ${ey + 47} C194 ${ey + 46} 188 ${ey + 47} 180 ${ey + 46} Z" fill="url(#hair)" filter="url(#soft)"/>`);

  // Lips: a full upper and lower lip that curve up with the smile.
  const smile = p.smile ?? 6;
  const my = ey + 52;
  const lip = woman ? sk.lip : mix(sk.lip, sk.shade, 0.5);
  const cu = 2 + smile * 0.45; // how far the corners lift
  const L = 179, R = 221;
  const open = smile >= 8 ? 2 + (smile - 8) * 0.8 : 0; // a little gap, showing teeth, for a big smile
  parts.push(`<path d="M${L} ${my - cu} Q190 ${my - 6} 200 ${my - 3} Q210 ${my - 6} ${R} ${my - cu} Q200 ${my + 1} ${L} ${my - cu} Z" fill="${dark(lip, 0.12)}"/>`);
  if (open) parts.push(`<path d="M${L + 3} ${my - cu + 0.5} Q200 ${my + 1 + open * 1.6} ${R - 3} ${my - cu + 0.5} Q200 ${my + 1} ${L + 3} ${my - cu + 0.5} Z" fill="#f6efe6"/>`);
  parts.push(`<path d="M${L} ${my - cu} Q200 ${my + 7 + smile * 0.55 + open} ${R} ${my - cu} Q200 ${my + 1.5 + open * 1.4} ${L} ${my - cu} Z" fill="${lip}"/>`);
  parts.push(`<path d="M193 ${my + 4 + smile * 0.35 + open} Q200 ${my + 5.5 + smile * 0.35 + open} 207 ${my + 4 + smile * 0.35 + open}" stroke="#fff" stroke-width="1.6" opacity="0.25" fill="none"/>`);
  parts.push(`<path d="M${L} ${my - cu} Q200 ${my + 1.5} ${R} ${my - cu}" stroke="${dark(lip, 0.45)}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="${open ? 0.5 : 1}"/>`);
  // Smile lines at the corners of the mouth and lifted cheeks.
  parts.push(`<path d="M${L - 4} ${my - cu - 6} q-3 6 1 11 M${R + 4} ${my - cu - 6} q3 6 -1 11" stroke="${sk.shade}" stroke-width="2" fill="none" opacity="0.45" filter="url(#soft)"/>`);
  parts.push(`<ellipse cx="200" cy="${my + 15 + smile * 0.3}" rx="12" ry="4" fill="${sk.shade}" opacity="0.3" filter="url(#b2)"/>`);
  if (p.bindi) parts.push(`<circle cx="200" cy="${ey - 30}" r="${p.bindi === "big" ? 5 : 3.4}" fill="#b3122e"/><circle cx="199" cy="${ey - 31}" r="1" fill="#fff" opacity="0.4"/>`);

  // A gentle vignette, like a photo.
  parts.push(`<rect width="400" height="500" fill="none" stroke="${dark(p.bg, 0.5)}" stroke-width="80" opacity="0.18" filter="url(#b24)"/>`);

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
