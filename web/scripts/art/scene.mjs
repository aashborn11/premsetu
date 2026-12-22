// The PremSetu home picture: two families meeting on a garlanded bridge over a lamp-lit river.
// One drawing, two lights (dawn for the light theme, a lamp-lit evening for the dark one) and two crops.
import * as K from "./kit.mjs";
const { f, mix, light, dark, rng } = K;

export const LIGHTS = {
  dawn: { skyTop: "#fff9f1", sky2: "#fde3cd", sky3: "#f9c4a2", sky4: "#f2a184", sun: "#fff3d2", sunEdge: "#ffd58c", ring: "#e9a75a", far: "#eda88f", far2: "#dd8a7b", stone: "#eec59a", stoneDark: "#c98a63", stoneLine: "#a9684a", wall: "#e9b48c", wall2: "#d99a78", window: "#8a3d4a", water1: "#f3b193", water2: "#d98583", water3: "#a65a70", ripple: "#ffe7c9", tree: "#5d8560", tree2: "#457052", trunk: "#7b4a35", cloud: "#fff9f0", glow: 0.55, bird: "#a3505a", people: 0, tint: null },
  evening: { skyTop: "#1a1311", sky2: "#341d33", sky3: "#6b3150", sky4: "#a9505a", sun: "#fff0cc", sunEdge: "#f7cf8e", ring: "#d9a55c", far: "#54304d", far2: "#432541", stone: "#a86a5a", stoneDark: "#6b3a45", stoneLine: "#482638", wall: "#7a4350", wall2: "#5f3344", window: "#ffc766", water1: "#8b4156", water2: "#4f2747", water3: "#2a1830", ripple: "#ffce86", tree: "#2f4a44", tree2: "#243a39", trunk: "#3d2430", cloud: "#8a4a60", glow: 1, bird: "#f0c9a0", people: 1, tint: "#2a1230" },
};

const deck = (x) => -150 + (x / 760) ** 2 * 92;
const deckPath = (x1, x2, dy = 0, step = 40) => { let s = ""; const n = Math.round(Math.abs(x2 - x1) / step), d = (x2 - x1) / n; for (let i = 0; i <= n; i++) s += `${i ? "L" : ""}${f(x1 + i * d)} ${f(deck(x1 + i * d) + dy)} `; return s; };
// a Mughal (ogee) arch opening
const ogee = (cx, base, w, h) => `M${f(cx - w / 2)} ${base} L${f(cx - w / 2)} ${f(base - h * 0.45)} C${f(cx - w / 2)} ${f(base - h * 0.8)} ${f(cx - w * 0.16)} ${f(base - h * 0.84)} ${f(cx)} ${f(base - h)} C${f(cx + w * 0.16)} ${f(base - h * 0.84)} ${f(cx + w / 2)} ${f(base - h * 0.8)} ${f(cx + w / 2)} ${f(base - h * 0.45)} L${f(cx + w / 2)} ${base} Z`;
const dome = (cx, y, w, h, c, fin = K.GOLD) => `<path d="M${f(cx - w / 2)} ${y} C${f(cx - w * 0.66)} ${f(y - h * 0.5)} ${f(cx - w * 0.2)} ${f(y - h * 0.8)} ${f(cx)} ${f(y - h)} C${f(cx + w * 0.2)} ${f(y - h * 0.8)} ${f(cx + w * 0.66)} ${f(y - h * 0.5)} ${f(cx + w / 2)} ${y} Z" fill="${c}"/><path d="M${f(cx)} ${f(y - h + 2)} v${f(-h * 0.28)}" stroke="${fin}" stroke-width="${f(w * 0.045)}" stroke-linecap="round"/><circle cx="${f(cx)}" cy="${f(y - h * 1.1)}" r="${f(w * 0.05)}" fill="${fin}"/>`;

function skyline(c, c2) {
  const fin = light(c2, 0.35);
  let s = "";
  const block = (x, w, h, col = c) => { s += `<rect x="${x}" y="${-h}" width="${w}" height="${h + 40}" fill="${col}"/>`; };
  // temple shikhara
  for (const [x, w, h] of [[-660, 92, 236], [-584, 60, 150]]) s += `<path d="M${x - w / 2} 40 V-60 C${x - w * 0.46} ${-h * 0.7} ${x - w * 0.2} ${-h * 0.92} ${x} ${-h} C${x + w * 0.2} ${-h * 0.92} ${x + w * 0.46} ${-h * 0.7} ${x + w / 2} -60 V40 Z" fill="${c}"/>` + [0.35, 0.5, 0.65, 0.8].map((u) => `<path d="M${f(x - w * 0.5 * Math.sqrt(1 - u * u))} ${f(-h * u)} Q${x} ${f(-h * u + 9)} ${f(x + w * 0.5 * Math.sqrt(1 - u * u))} ${f(-h * u)}" stroke="${c2}" stroke-width="3" fill="none" opacity="0.7"/>`).join("") + `<path d="M${x} ${-h} v-26 M${x} ${-h - 25} l24 7 l-24 8" stroke="${fin}" fill="${fin}" stroke-width="3"/>`;
  block(-520, 90, 92); block(-440, 70, 128, c2); s += dome(-405, -126, 52, 40, c2, fin);
  block(-366, 100, 84);
  // gurudwara: white domes, small corner domes
  block(-262, 116, 96, c2); s += dome(-204, -94, 78, 66, c, fin) + dome(-250, -94, 28, 26, c, fin) + dome(-158, -94, 28, 26, c, fin);
  // mosque: dome and two slim minarets
  block(190, 150, 84, c2); s += dome(265, -82, 104, 92, c, fin);
  for (const x of [186, 344]) s += `<rect x="${x - 7}" y="-196" width="14" height="240" fill="${c}"/><rect x="${x - 11}" y="-150" width="22" height="6" fill="${c2}"/>` + dome(x, -194, 20, 22, c, fin);
  block(362, 86, 70);
  // church: gable and spire
  s += `<path d="M452 40 V-104 L484 -140 L516 -104 V40 Z" fill="${c2}"/><path d="M466 -126 L484 -238 L502 -126 Z" fill="${c}"/><path d="M484 -236 v-30 M474 -254 h20" stroke="${fin}" stroke-width="4"/>`;
  block(520, 70, 90);
  // stupa
  s += `<path d="M590 40 V-56 C592 -128 690 -128 692 -56 V40 Z" fill="${c}"/><rect x="630" y="-128" width="22" height="16" fill="${c2}"/><path d="M641 -128 v-40 M630 -140 h22 M633 -150 h16 M636 -160 h10" stroke="${fin}" stroke-width="4"/>`;
  block(690, 60, 74, c2);
  return s;
}

function haveli(L, x, base, side) {
  // a family house by the water: jharokha windows, a parapet, roof pavilions, a garland over the door
  const w = 330, h = 330;
  let s = `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${L.wall}"/><rect x="${side > 0 ? x : x + w - 70}" y="${base - h}" width="70" height="${h}" fill="${L.wall2}" opacity="0.6"/>`;
  s += `<rect x="${x - 12}" y="${base - h - 14}" width="${w + 24}" height="18" rx="3" fill="${light(L.stone, 0.15)}"/>`;
  for (let i = 0; i < 12; i++) s += `<path d="${ogee(x + 14 + i * 27.5, base - h - 13, 22, 30)}" fill="${light(L.stone, 0.05)}"/>`;
  for (const cx of [x + 58, x + w - 58]) {
    s += `<rect x="${cx - 38}" y="${base - h - 34}" width="76" height="10" fill="${L.stone}"/>` + [-32, -11, 10, 27].map((d) => `<rect x="${cx + d}" y="${base - h - 86}" width="6" height="54" fill="${L.stone}"/>`).join("") + `<rect x="${cx - 44}" y="${base - h - 94}" width="88" height="10" rx="3" fill="${light(L.stone, 0.2)}"/>` + dome(cx, base - h - 94, 72, 52, L.wall2);
  }
  s += `<rect x="${x - 6}" y="${base - 178}" width="${w + 12}" height="10" fill="${light(L.stone, 0.1)}"/>`;
  for (const [i, cx] of [x + 62, x + w / 2, x + w - 62].entries()) {
    // upper jharokha
    s += `<path d="M${cx - 40} ${base - 206} h80 l-10 16 h-60 Z" fill="${L.wall2}"/><rect x="${cx - 38}" y="${base - 232}" width="76" height="28" fill="${light(L.stone, 0.12)}"/>` + Array.from({ length: 6 }, (_, k) => `<path d="M${cx - 34 + k * 12.5} ${base - 206} v-22" stroke="${L.stoneDark}" stroke-width="3"/>`).join("");
    s += `<path d="${ogee(cx, base - 232, 62, 66)}" fill="${L.window}"/><path d="${ogee(cx, base - 232, 62, 66)}" fill="none" stroke="${light(L.stone, 0.3)}" stroke-width="6"/>`;
    s += `<path d="M${cx - 46} ${base - 298} Q${cx} ${base - 326} ${cx + 46} ${base - 298} Z" fill="${L.wall2}"/>`;
    if (L.glow > 0.9) s += `<circle cx="${cx}" cy="${base - 256}" r="66" fill="url(#glow)" opacity="0.45"/>`;
    // ground floor
    if (i === 1) s += `<path d="${ogee(cx, base, 92, 146)}" fill="${L.window}"/><path d="${ogee(cx, base, 92, 146)}" fill="none" stroke="${light(L.stone, 0.3)}" stroke-width="8"/>` + K.garland(cx - 50, base - 118, cx + 50, base - 118, 24, 6.5, 40 + side) + K.strand(cx - 52, base - 118, 6, 6, 3) + K.strand(cx + 52, base - 118, 6, 6, 4);
    else s += `<path d="${ogee(cx, base - 24, 54, 92)}" fill="${mix(L.window, L.wall2, 0.25)}"/><path d="${ogee(cx, base - 24, 54, 92)}" fill="none" stroke="${light(L.stone, 0.25)}" stroke-width="5"/>`;
  }
  return s;
}
function tree(L, x, base, r, seed, flowers) {
  const R = rng(seed); let s = `<path d="M${x - 12} ${base} C${x - 6} ${base - r * 0.8} ${x - 20} ${base - r} ${x - r * 0.4} ${base - r * 1.5} M${x + 2} ${base} C${x + 4} ${base - r} ${x + 10} ${base - r * 1.1} ${x + r * 0.4} ${base - r * 1.6}" stroke="${L.trunk}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r, px = x + Math.cos(a) * d * 1.15, py = base - r * 1.75 + Math.sin(a) * d * 0.8; s += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(r * (0.2 + R() * 0.14))}" ry="${f(r * (0.15 + R() * 0.1))}" fill="${mix(L.tree, L.tree2, i < 22 ? 0.6 + R() * 0.4 : R() * 0.4)}" transform="rotate(${f(R() * 60 - 30)} ${f(px)} ${f(py)})"/>`; }
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r, px = x + Math.cos(a) * d * 1.2, py = base - r * 1.75 + Math.sin(a) * d * 0.82; s += flowers ? `<circle cx="${f(px)}" cy="${f(py)}" r="${f(3 + R() * 4)}" fill="${flowers[i % flowers.length]}"/>` : `<ellipse cx="${f(px)}" cy="${f(py)}" rx="9" ry="3.500" fill="${light(L.tree, 0.25)}" opacity="0.7" transform="rotate(${f(R() * 180)} ${f(px)} ${f(py)})"/>`; }
  return s;
}

const PEOPLE = {
  bride: K.woman({ dress: "lehenga", cloth: "#a3203a", drape: "#e8a33a", veil: true, tikka: true, style: "long", pose: "offer", blouse: "#7c1830", eyes: "closed", hold: `<g>${K.garland(62, -234, 104, -206, 18, 6, 3)}</g>` }),
  groom: K.man({ dress: "sherwani", cloth: "#f4e6cb", trim: "#c9922f", hat: "safa", hatColor: "#c7324a", pose: "offer", stole: "#c7324a" }),
  brideMum: K.woman({ dress: "saree", cloth: "#2f7d72", style: "bun", pose: "fold", skin: "wheat", hair: "#4a3a36" }),
  brideDad: K.man({ dress: "kurta", cloth: "#f6ead2", jacket: "#7a2f43", pose: "fold", moustache: true, hair: "#6d625e", glasses: true }),
  sister: K.woman({ dress: "suit", cloth: "#e6963c", drape: "#c94463", style: "braid", pose: "wave", skin: "fair" }),
  uncle: K.man({ dress: "kurta", cloth: "#7d9a6a", hat: "pagri", hatColor: "#2f4f86", beard: true, pose: "fold", skin: "wheat" }),
  groomMum: K.woman({ dress: "saree", cloth: "#c65a7c", trim: "#f0c25c", style: "bun", pose: "fold", skin: "brown", hair: "#33211c" }),
  groomDad: K.man({ dress: "kurta", cloth: "#efe0c2", jacket: "#2e566a", pose: "fold", skin: "brown", hat: "safa", hatColor: "#e08a2c", moustache: true, hair: "#857a74" }),
  brother: K.man({ dress: "kurta", cloth: "#4b8f9b", pose: "wave", skin: "wheat" }),
  friend: K.woman({ dress: "suit", cloth: "#7a5a9a", scarf: "#e9b7a4", pose: "fold", drape: "#e9b7a4", skin: "fair" }),
};

/** @param {{light?: "dawn"|"evening", box: [number,number,number,number], width: number, tight?: boolean, skyline?: boolean}} o */
export function scene(o) {
  const L = LIGHTS[o.light ?? "dawn"], night = o.light === "evening";
  const [bx, by, bw, bh] = o.box, R = rng(77);
  const ph = o.people ?? 168;
  const gap = o.tight ? 0.8 : 1;
  const water = 52;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bx} ${by} ${bw} ${bh}" width="${o.width}" height="${Math.round((o.width * bh) / bw)}"><defs>${K.GLOW}${K.GRAIN("grain", night ? 0.1 : 0.14, 0.7)}${K.WOBBLE("wob", 3.2, 0.035)}
  <filter id="ripple" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="turbulence" baseFrequency="0.006 0.07" numOctaves="2" seed="3" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="26" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.6 0.6"/></filter>
  <filter id="soft"><feGaussianBlur stdDeviation="5"/></filter><filter id="haze"><feGaussianBlur stdDeviation="22"/></filter>
  <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="${by}" x2="0" y2="${water}"><stop offset="0.02" stop-color="${L.skyTop}"/><stop offset="0.34" stop-color="${mix(L.skyTop, L.sky2, 0.75)}"/><stop offset="0.68" stop-color="${L.sky3}"/><stop offset="1" stop-color="${L.sky4}"/></linearGradient>
  <linearGradient id="water" gradientUnits="userSpaceOnUse" x1="0" y1="${water}" x2="0" y2="430"><stop offset="0" stop-color="${L.water1}"/><stop offset="0.45" stop-color="${L.water2}"/><stop offset="1" stop-color="${L.water3}"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="${L.sun}"/><stop offset="0.8" stop-color="${mix(L.sun, L.sunEdge, 0.5)}"/><stop offset="1" stop-color="${L.sunEdge}"/></radialGradient>
  <radialGradient id="halo"><stop offset="0" stop-color="${L.sun}" stop-opacity="0.85"/><stop offset="1" stop-color="${L.sun}" stop-opacity="0"/></radialGradient>
  <linearGradient id="face" gradientUnits="userSpaceOnUse" x1="0" y1="-150" x2="0" y2="${water}"><stop offset="0" stop-color="${L.stone}"/><stop offset="1" stop-color="${mix(L.stone, L.stoneDark, 0.65)}"/></linearGradient>
  </defs>`;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#sky)"/>`;
  // stars
  if (night) for (let i = 0; i < 90; i++) s += `<circle cx="${f(-1200 + R() * 2400)}" cy="${f(-900 + R() * 640)}" r="${f(0.8 + R() * 1.7)}" fill="#ffeccb" opacity="${f(0.25 + R() * 0.6)}"/>`;
  // sun or moon with a mandala of thin petals
  const sy = -285, sr = 196;
  s += `<circle cx="0" cy="${sy}" r="460" fill="url(#halo)" opacity="${night ? 0.34 : 0.75}"/>`;
  s += `<g fill="none" stroke="${L.ring}" opacity="${night ? 0.42 : 0.5}">` + Array.from({ length: 36 }, (_, i) => `<path transform="translate(0 ${sy}) rotate(${i * 10})" d="M0 -${sr + 16} C-17 -${sr + 34} -13 -${sr + 56} 0 -${sr + 72} C13 -${sr + 56} 17 -${sr + 34} 0 -${sr + 16} Z" stroke-width="1.700"/>`).join("") + `<circle cx="0" cy="${sy}" r="${sr + 11}" stroke-width="1.700"/><circle cx="0" cy="${sy}" r="${sr + 84}" stroke-width="2.600" stroke-dasharray="0.100 9" stroke-linecap="round"/></g>`;
  s += `<circle cx="0" cy="${sy}" r="${sr}" fill="url(#sun)"/>`;
  // clouds: layered, long and curled, as in court paintings
  const cloud = (x, y, k, op) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${L.cloud}" opacity="${op}"><path d="M-150 14 C-170 -6 -130 -20 -112 -8 C-104 -38 -54 -40 -44 -14 C-26 -44 30 -42 38 -10 C60 -30 104 -22 104 2 C132 -8 158 10 140 22 C60 30 -70 30 -150 14 Z"/></g>`;
  s += cloud(-820, -470, 1.15, night ? 0.32 : 0.8) + cloud(-440, -400, 0.72, night ? 0.26 : 0.7) + cloud(560, -500, 0.95, night ? 0.3 : 0.75) + cloud(930, -380, 0.8, night ? 0.26 : 0.7) + cloud(330, -345, 0.5, night ? 0.2 : 0.6);
  // birds, homing
  for (const [x, y, k] of [[-300, -520, 1], [-262, -548, 0.7], [-338, -556, 0.8], [420, -430, 0.8], [452, -452, 0.6]]) s += `<path transform="translate(${x} ${y}) scale(${k})" d="M-18 -6 Q-8 -12 0 0 Q8 -12 18 -6" fill="none" stroke="${L.bird}" stroke-width="3.200" stroke-linecap="round"/>`;
  // two kites
  if (!night) for (const [x, y, c, r] of [[-590, -560, "#c7324a", 14], [690, -590, "#2f7d72", -16]]) s += `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -26 L22 0 L0 28 L-22 0 Z" fill="${c}"/><path d="M0 -26 V28 M-22 0 Q0 -14 22 0" stroke="#fff3dc" stroke-width="1.700" fill="none"/><path d="M-7 28 L7 28 L0 38 Z" fill="#f0a22f"/></g><path d="M${x} ${y + 26} Q${x * 0.8} ${y + 260} ${x * 1.2} -60" stroke="${L.stoneLine}" stroke-width="1" fill="none" opacity="0.4"/>`;
  s += `<g filter="url(#wob)"><g opacity="${night ? 0.95 : 0.6}" transform="translate(0 -20) scale(1.14 1.5)">${skyline(L.far, L.far2)}</g></g>`;
  s += `<rect x="-1300" y="-30" width="2600" height="90" fill="${mix(L.sky4, L.sun, night ? 0.1 : 0.4)}" opacity="0.55" filter="url(#haze)"/>`;
  s += `<rect x="-1300" y="${water}" width="2600" height="520" fill="url(#water)"/>`;

  // ---- banks -------------------------------------------------------------------------------------------------
  const bank = (dir) => {
    const X = (v) => dir * v;
    let b = tree(L, X(1130), -40, 130, 5 + dir, null) + haveli(L, dir > 0 ? 800 : -1130, -52, dir) + tree(L, X(770), -54, 74, 9 + dir * 2, dir > 0 ? ["#f0a22f", "#f6bf4a"] : ["#d9486a", "#f2a0ae"]);
    // ghat: broad steps down to the water
    for (let i = 0; i < 6; i++) { const y = -56 + i * 19, inner = 742 - i * 14; b += `<rect x="${dir > 0 ? inner : -1300}" y="${y}" width="${1300 - inner}" height="20" fill="${mix(L.stone, L.stoneDark, i * 0.13)}"/><rect x="${dir > 0 ? inner : -1300}" y="${y}" width="${1300 - inner}" height="5" fill="${light(L.stone, 0.32)}" opacity="${f(0.8 - i * 0.1)}"/>`; }
    return b;
  };
  // ---- bridge ------------------------------------------------------------------------------------------------
  const arches = [[-560, 158], [-292, 196], [0, 226], [292, 196], [560, 158]];
  let br = `<path d="M${deckPath(-790, 790)} L790 ${water} L-790 ${water} Z ${arches.map(([x, w]) => ogee(x, water, w, water - deck(x) - 52)).join(" ")}" fill="url(#face)" fill-rule="evenodd"/>`;
  for (const [x, w] of arches) {
    const h = water - deck(x) - 52;
    br += `<path d="${ogee(x + 13, water, w - 22, h - 8)}" fill="${L.stoneDark}" opacity="0.32"/><path d="${ogee(x, water, w, h)}" fill="none" stroke="${light(L.stone, 0.4)}" stroke-width="7"/><path d="${ogee(x, water, w + 22, h + 13)}" fill="none" stroke="${L.stoneLine}" stroke-width="2" opacity="0.5"/>`;
  }
  // a carved flower between the arches
  for (const x of [-426, -146, 146, 426]) { const y = deck(x) + 74; br += `<g transform="translate(${x} ${f(y)})">` + Array.from({ length: 8 }, (_, i) => `<ellipse rx="5" ry="12" cy="-12" transform="rotate(${i * 45})" fill="${light(L.stone, 0.34)}"/>`).join("") + `<circle r="5.500" fill="${L.stoneDark}"/></g>`; }
  br += `<path d="M${deckPath(-790, 790, 14)}" fill="none" stroke="${light(L.stone, 0.42)}" stroke-width="10"/><path d="M${deckPath(-790, 790, 24)}" fill="none" stroke="${L.stoneLine}" stroke-width="2.500" opacity="0.55"/>`;
  // back railing
  let rail = `<path d="M${deckPath(-780, 780, -46)}" fill="none" stroke="${light(L.stone, 0.3)}" stroke-width="9"/><path d="M${deckPath(-780, 780, -8)}" fill="none" stroke="${mix(L.stone, L.stoneDark, 0.3)}" stroke-width="7"/>`;
  for (let x = -770; x <= 770; x += 22) rail += `<path d="M${x} ${f(deck(x) - 44)} v36" stroke="${mix(L.stone, L.stoneDark, 0.22)}" stroke-width="5"/>`;
  const posts = [-740, -592, -444, -296, -148, 148, 296, 444, 592, 740];
  for (const x of posts) rail += `<rect x="${x - 9}" y="${f(deck(x) - 72)}" width="18" height="74" rx="2" fill="${L.stone}"/><rect x="${x - 13}" y="${f(deck(x) - 78)}" width="26" height="8" rx="3" fill="${light(L.stone, 0.35)}"/>` + dome(x, f(deck(x) - 78), 20, 16, light(L.stone, 0.2), K.GOLD);
  // people, families either side and the two of them in the middle
  const P = PEOPLE, put = (p, x, h, flip) => K.at(P[p], x * gap, deck(x * gap) + 5, h * (ph / 168), flip);
  let people = (o.tight ? "" : put("friend", -462, 158, false) + put("brother", 452, 172, true)) + put("uncle", -396, 172, false) + put("sister", -322, 157, false) + put("brideDad", -252, 170, false) + put("brideMum", -190, 158, false);
  people += put("groomMum", 196, 158, true) + put("groomDad", 262, 173, true);
  people += K.at(K.woman({ dress: "lehenga", cloth: "#d9793a", drape: "#3f8a7c", style: "braid", pose: "wave", skin: "brown", blouse: "#8b2f4a" }), 326 * gap, deck(326 * gap) + 5, 152 * (ph / 168), true);
  people += K.at(K.man({ dress: "suit", cloth: "#4a3f5c", legs: "#4a3f5c", pose: "fold", skin: "deep", shoes: "#2a1a18" }), 392 * gap, deck(392 * gap) + 5, 170 * (ph / 168), true);
  people += K.at(P.bride, -46, deck(0) + 6, 170 * (ph / 168), false) + K.at(P.groom, 52, deck(0) + 6, 178 * (ph / 168), true);
  // garlands along the face of the bridge, strands at each post
  let fl = "";
  const gx = [-740, -592, -444, -296, -148, 0, 148, 296, 444, 592, 740];
  for (let i = 0; i < gx.length - 1; i++) fl += K.garland(gx[i], deck(gx[i]) + 20, gx[i + 1], deck(gx[i + 1]) + 20, 30, 7.2, 100 + i * 9);
  for (const [i, x] of gx.entries()) fl += K.strand(x, f(deck(x) + 24), 4, 7, 300 + i);
  const lamps = posts.map((x) => K.diya(x + 40, deck(x + 40) + 9, 17, L.glow * 0.8)).join("");

  const all = `<g>${bank(-1)}${bank(1)}</g><g>${br}${rail}</g>`;
  // reflections first, then the real thing
  s += `<g filter="url(#ripple)" opacity="${night ? 0.5 : 0.42}"><g transform="translate(0 ${water * 2}) scale(1 -1)">${all}${people}</g></g>`;
  s += `<g filter="url(#ripple)" opacity="0.55"><ellipse cx="0" cy="${water + 190}" rx="150" ry="210" fill="${L.sun}" opacity="0.6"/></g>`;
  s += `<g filter="url(#wob)">${all}</g>`;
  s += `<rect x="-1300" y="${water - 5}" width="2600" height="9" fill="${L.ripple}" opacity="0.4" filter="url(#soft)"/>`;
  s += people + fl + lamps;
  // light on the water
  for (let i = 0; i < 90; i++) { const u = R(), y = water + 12 + u * u * 340, x = -1200 + R() * 2400, w = 24 + u * 100 * R(); s += `<path d="M${f(x)} ${f(y)} q${f(w / 2)} ${f(-2 - u * 3)} ${f(w)} 0" stroke="${L.ripple}" stroke-width="${f(1.4 + u * 1.8)}" fill="none" opacity="${f(0.18 + R() * 0.35)}" stroke-linecap="round"/>`; }
  // floating lamps on leaves, drifting from both banks to the middle
  const floats = [[-520, 120, 26], [-340, 172, 32], [-214, 118, 22], [-96, 214, 40], [70, 138, 25], [196, 236, 42], [330, 156, 29], [506, 206, 36], [-640, 236, 40], [690, 128, 24], [-860, 150, 28], [880, 226, 38], [-420, 300, 46], [470, 318, 48], [-20, 316, 50], [-1010, 270, 42], [1060, 150, 27]];
  for (const [x, y, w] of floats) {
    s += `<ellipse cx="${x}" cy="${f(y + w * 1.1)}" rx="${f(w * 0.55)}" ry="${f(w * 1.05)}" fill="#ffc45e" opacity="${night ? 0.34 : 0.26}" filter="url(#soft)"/>` + K.pad(x, y + w * 0.2, w * 1.9, night ? "#355a4c" : "#5b8a62") + K.marigold(x - w * 0.62, y + w * 0.06, w * 0.15, "#e5771f", x) + K.marigold(x + w * 0.62, y + w * 0.1, w * 0.13, "#d9486a", x + 1) + K.diya(x, y, w, L.glow);
  }
  // lotuses in the near corners
  const lot = [[-1080, 372, 130], [-940, 404, 96], [1040, 384, 128], [900, 410, 92], [-330, 402, 84], [340, 408, 88]];
  for (const [x, y, w] of lot) s += K.pad(x - w * 0.7, y + 10, w * 1.3, night ? "#2f5247" : "#4d7d5b") + K.pad(x + w * 0.6, y + 22, w * 1.1, night ? "#274740" : "#5b8a62") + K.lotus(x, y + 8, w, night ? "#c86a86" : "#ea8fa2");
  // petals in the air
  for (let i = 0; i < 34; i++) { const x = -1100 + R() * 2200, y = -480 + R() * 560; s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="3" ry="6" fill="${["#f0a22f", "#d9486a", "#f7c76a"][i % 3]}" opacity="0.75" transform="rotate(${f(R() * 180)} ${f(x)} ${f(y)})"/>`; }
  if (L.tint) s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${L.tint}" opacity="0.08"/>`;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" filter="url(#grain)" opacity="0.8"/></svg>`;
  return s;
}
