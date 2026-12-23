// The demo's sample people (ids from supabase/seed.sql). Fictional, drawn in code, on purpose clearly illustrations:
// a sample profile never gets a real person's face.
import * as K from "./kit.mjs";
import { bust } from "./bust.mjs";
const { light, dark, mix, f, rng } = K;

const arch = (cx, base, w, h) => `M${cx - w / 2} ${base} V${base - h * 0.55} C${cx - w / 2} ${base - h * 0.86} ${cx - w * 0.15} ${base - h * 0.9} ${cx} ${base - h} C${cx + w * 0.15} ${base - h * 0.9} ${cx + w / 2} ${base - h * 0.86} ${cx + w / 2} ${base - h * 0.55} V${base} Z`;
const BACK = {
  arch: (c) => `<path d="${arch(200, 520, 356, 494)}" fill="${light(c, 0.3)}"/><path d="${arch(200, 520, 310, 460)}" fill="${light(c, 0.52)}"/><path d="${arch(200, 520, 356, 494)}" fill="none" stroke="${dark(c, 0.12)}" stroke-width="3" stroke-dasharray="0.1 10" stroke-linecap="round"/>`,
  garden: (c, s) => { const R = rng(s); return `<circle cx="296" cy="112" r="74" fill="${light(c, 0.6)}" opacity="0.8"/>` + Array.from({ length: 26 }, (_, i) => { const left = i % 2, x = left ? R() * 92 - 14 : 322 + R() * 92, y = 150 + R() * 330; return K.mangoLeaf(x, y, 58 + R() * 46, (left ? -40 : 40) + R() * 70 - 35 + 180, mix("#4f8557", c, R() * 0.45)); }).join("") + Array.from({ length: 9 }, (_, i) => K.marigold(i % 2 ? R() * 76 : 326 + R() * 70, 190 + R() * 270, 10 + R() * 8, i % 3 ? "#ef9f2f" : "#e2566f", i)).join(""); },
  evening: (c, s) => { const R = rng(s); return Array.from({ length: 22 }, () => `<circle cx="${f(R() * 400)}" cy="${f(R() * 330)}" r="${f(7 + R() * 21)}" fill="${light(c, 0.6)}" opacity="${f(0.16 + R() * 0.3)}"/>`).join("") + K.garland(-20, 26, 140, 26, 34, 10, 3) + K.garland(140, 26, 300, 26, 34, 10, 4) + K.garland(300, 26, 460, 26, 34, 10, 5); },
  window: (c) => `<rect x="34" y="34" width="332" height="480" rx="10" fill="${light(c, 0.42)}"/><rect x="50" y="50" width="300" height="470" fill="#fdebd2"/><circle cx="286" cy="124" r="36" fill="#ffd894"/><path d="M50 330 v-52 h34 v-34 q22 -30 44 0 v34 h34 v-20 q14 -26 28 0 v20 h30 v-60 q34 -50 68 0 v60 h62 v52 Z" fill="${mix(c, "#f0b596", 0.55)}"/><path d="M200 50 V520 M50 250 H350" stroke="${light(c, 0.42)}" stroke-width="9"/>`,
  books: (c, s) => { const R = rng(s), col = ["#9b2d40", "#2f6f78", "#e2a63d", "#6d3a55", "#7d9a6a", "#f3dfc4", "#c67747"]; let o = `<rect width="400" height="500" fill="${dark(c, 0.06)}"/>`; for (const y of [128, 268, 408]) { let x = 6; while (x < 394) { const w = 14 + R() * 17, h = 70 + R() * 34; o += `<rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" rx="2" fill="${mix(col[Math.floor(R() * 7)], c, 0.42)}"/>`; x += w + 2 + (R() > 0.86 ? 34 : 0); } o += `<rect y="${y}" width="400" height="13" fill="${mix("#9a5532", c, 0.35)}"/>`; } return o; },
};

const P = (n) => `00000000-0000-4000-8000-00000000${n}`;
export const PEOPLE = [
  { id: P(1001), file: "rohan", bg: "#c3d3c0", back: "books", o: { skin: "wheat", neck: "shirt", cloth: "#3f6f92", style: "side", glasses: true, beard: "stubble" } },
  { id: P(1002), file: "arjun", bg: "#eab795", back: "arch", o: { skin: "brown", neck: "kurta", cloth: "#d99a2b", trim: "#8a4a1c", style: "short", moustache: true } },
  { id: P(1003), file: "karan", bg: "#edd394", back: "window", o: { skin: "fair", neck: "suit", cloth: "#39496a", tie: "#c2703a", hat: "#2f4f86", beard: "full" } },
  { id: P(1004), file: "imran", bg: "#a9cbc4", back: "arch", o: { skin: "wheat", neck: "jacket", cloth: "#f6f0e2", jacket: "#2e6b66", shirt: "#fffaf0", style: "side", beard: "short", eyes: "smile" } },
  { id: P(1005), file: "joseph", bg: "#e3cdaa", back: "books", o: { skin: "deep", neck: "shirt", cloth: "#6f7d4c", style: "curly", moustache: true, glasses: "#5a3b22" } },
  { id: P(1006), file: "dev", bg: "#cdc2e0", back: "garden", o: { skin: "wheat", neck: "kurta", cloth: "#2f7a6d", trim: "#e2a63d", style: "short", eyes: "smile" } },
  { id: P(2001), file: "aditi", bg: "#f3c1a4", back: "arch", o: { woman: 1, skin: "fair", style: "long", neck: "round", cloth: "#b0325c", pallu: "#eab84e", earrings: "jhumka", bindi: 1, necklace: 1 } },
  { id: P(2002), file: "sneha", bg: "#ecc777", back: "garden", o: { woman: 1, skin: "deep", style: "braid", neck: "round", cloth: "#c23f4d", pallu: "#1f7a5c", earrings: "jhumka", bindi: 1, flower: 1, nose: 1, eyes: "smile" } },
  { id: P(2003), file: "priya", bg: "#a8c8d6", back: "window", o: { woman: 1, skin: "brown", style: "bob", neck: "v", cloth: "#f4ead8", trim: "#c9922f", earrings: "stud", bindi: 1 } },
  { id: P(2004), file: "harleen", bg: "#dfb2c2", back: "evening", o: { woman: 1, skin: "fair", style: "bun", neck: "round", cloth: "#7d2b55", dupatta: "#e98a3a", earrings: "jhumka" } },
  { id: P(2005), file: "sana", bg: "#c0ceb2", back: "arch", o: { woman: 1, skin: "fair", scarf: "#d98a94", cloth: "#5a4a86", neck: "round", glasses: "#7a4a3a" } },
  { id: P(2006), file: "maya", bg: "#e8c98f", back: "books", o: { woman: 1, skin: "wheat", style: "wavy", neck: "round", cloth: "#2d5a86", dupatta: "#f0e2c8", earrings: "stud", glasses: "#2a2220", eyes: "smile" } },
  // the wider demo circle (supabase/demo-seed.sql): only their profile picture is needed
  { id: P(1007), file: "vikram", small: false, bg: "#e6b98f", back: "window", o: { skin: "brown", neck: "shirt", cloth: "#8a3b46", style: "side", beard: "short" } },
  { id: P(1008), file: "sourav", small: false, bg: "#c9c0ae", back: "books", o: { skin: "wheat", neck: "kurta", cloth: "#f1e4cc", trim: "#a33a3f", style: "curly", glasses: "#2a2220", beard: "stubble" } },
  { id: P(1009), file: "harsh", small: false, bg: "#b9d0dc", back: "arch", o: { skin: "fair", neck: "jacket", cloth: "#fbf3e6", jacket: "#a8562f", shirt: "#fffaf0", style: "short", eyes: "smile" } },
  { id: P(1010), file: "tenzin", small: false, bg: "#b5cdb2", back: "garden", o: { skin: "wheat", neck: "round", cloth: "#7b2f3b", trim: "#e2a63d", style: "short" } },
  { id: P(1011), file: "aman", small: false, bg: "#eccb86", back: "arch", o: { skin: "wheat", neck: "suit", cloth: "#4a5a4c", tie: "#a33a3f", style: "side", moustache: true } },
  { id: P(2007), file: "ananya", small: false, bg: "#d8c3df", back: "arch", o: { woman: 1, skin: "wheat", style: "wavy", neck: "v", cloth: "#1f7a78", trim: "#f0b84e", earrings: "jhumka", bindi: 1, eyes: "smile" } },
  { id: P(2008), file: "lakshmi", small: false, bg: "#f0c08c", back: "evening", o: { woman: 1, skin: "brown", style: "bun", gajra: 1, neck: "round", cloth: "#2f6a4a", pallu: "#c23f4d", earrings: "jhumka", bindi: 1, necklace: 1, nose: 1 } },
  { id: P(2009), file: "grace", small: false, bg: "#b4d4d0", back: "window", o: { woman: 1, skin: "brown", style: "bob", neck: "round", cloth: "#e07a5f", trim: "#fff3dc", earrings: "stud", eyes: "smile" } },
  { id: P(2010), file: "ritu", small: false, bg: "#c7d3a8", back: "garden", o: { woman: 1, skin: "fair", style: "braid", neck: "round", cloth: "#d9992e", dupatta: "#8a2f4f", earrings: "stud", bindi: 1 } },
  { id: P(2011), file: "zoya", small: false, bg: "#d9b8a6", back: "books", o: { woman: 1, skin: "wheat", style: "long", neck: "v", cloth: "#3b3f63", trim: "#d8a24a", dupatta: "#e9d9bd", earrings: "jhumka", glasses: "#6b3a2e" } },
];
export const portraitSvg = (p, i = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="960" height="1200"><defs>${K.GRAIN("grain", 0.12, 1.6)}<radialGradient id="v" cx="0.5" cy="0.42" r="0.75"><stop offset="0.6" stop-color="${p.bg}" stop-opacity="0"/><stop offset="1" stop-color="${dark(p.bg, 0.45)}" stop-opacity="0.34"/></radialGradient></defs><rect width="400" height="500" fill="${p.bg}"/>${BACK[p.back](p.bg, 31 + i * 17)}<rect width="400" height="500" fill="url(#v)"/>${bust(p.o)}<rect width="400" height="500" filter="url(#grain)" opacity="0.8"/></svg>`;
