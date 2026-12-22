// The PremSetu picture kit: colours, people, lamps, flowers and buildings that every illustration on the site is
// drawn from, so they look like one hand made them. Everything here is original and drawn in code (SVG).
export const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => "#" + hexToRgb(a).map((v, i) => Math.round(v + (hexToRgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
export const light = (c, t) => mix(c, "#fff4e2", t);
export const dark = (c, t) => mix(c, "#2a0f1c", t);
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export const f = (n) => Math.round(n * 10) / 10;

export const SKIN = { fair: ["#d9a27a", "#bd7f5a"], wheat: ["#c58a5f", "#a56b45"], brown: ["#a86f49", "#875234"], deep: ["#845236", "#673c26"] };
export const GOLD = "#e2a63d";

// ---------- people -------------------------------------------------------------------------------------------
// Local space: feet at (0,0), about 400 tall, facing right (flip for left).
const dots = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, n > 1 ? i / (n - 1) : 0)).join("");

function face(o) {
  const [sk, sh] = SKIN[o.skin ?? "wheat"];
  const y = -330;
  let s = "";
  // neck
  s += `<path d="M-10 ${y + 14} L-11 ${y + 52} Q2 ${y + 62} 14 ${y + 52} L10 ${y + 20} Z" fill="${sh}"/>`;
  // head: soft three-quarter shape, chin and nose towards the right
  s += `<path d="M-25 ${y - 6} C-26 ${y - 34} 22 ${y - 38} 25 ${y - 6} C25.500 ${y + 2} 29 ${y + 6} 31 ${y + 10} C31.500 ${y + 13} 27 ${y + 13.500} 26 ${y + 15} C25.500 ${y + 21} 26 ${y + 23} 22 ${y + 29} C16 ${y + 37} 2 ${y + 37} -8 ${y + 30} C-20 ${y + 22} -25 ${y + 10} -25 ${y - 6} Z" fill="${sk}"/>`;
  // cheek
  s += `<ellipse cx="11" cy="${y + 15}" rx="7" ry="5" fill="#d9654f" opacity="0.28"/>`;
  // eye (a closed, smiling curve or an open almond), brow, mouth
  if (o.eyes === "open") s += `<path d="M9 ${y + 3} q6 -5.500 12 0 q-6 4 -12 0 Z" fill="#fff6ea"/><circle cx="16.500" cy="${y + 2}" r="2.900" fill="#25120e"/><path d="M8 ${y + 3} q6.500 -6.500 13.500 -0.500" fill="none" stroke="#25120e" stroke-width="2" stroke-linecap="round"/>`;
  else s += `<path d="M9 ${y + 2} q6 5 12.500 0" fill="none" stroke="#25120e" stroke-width="2.300" stroke-linecap="round"/>`;
  s += `<path d="M7 ${y - 7} q8 -5.500 15 -1.500" fill="none" stroke="#2c1712" stroke-width="2.300" stroke-linecap="round"/>`;
  s += `<path d="M13 ${y + 21} q5 4 9.500 0" fill="none" stroke="#8c3428" stroke-width="2.500" stroke-linecap="round"/>`;
  return s;
}
function ear(o, jewel) {
  const [sk, sh] = SKIN[o.skin ?? "wheat"], y = -330;
  let s = `<ellipse cx="-9" cy="${y + 6}" rx="5" ry="8" fill="${sk}"/><path d="M-10 ${y + 2} q4 4 1 9" fill="none" stroke="${sh}" stroke-width="1.600"/>`;
  if (jewel) s += `<circle cx="-8" cy="${y + 15}" r="2.600" fill="${GOLD}"/><path d="M-13 ${y + 25} q5 -12 10 0 Z" fill="${GOLD}"/><circle cx="-8" cy="${y + 27}" r="1.800" fill="#fbe3a4"/>`;
  return s;
}
function hairW(o) {
  const c = o.hair ?? "#22130f", y = -330;
  let back = "", front = "";
  if (o.style === "bun") back = `<circle cx="-27" cy="${y + 4}" r="15" fill="${c}"/>` + dots(9, (i) => { const a = (i / 9) * 6.283; return `<circle cx="${f(-27 + Math.cos(a) * 15)}" cy="${f(y + 4 + Math.sin(a) * 15)}" r="3.400" fill="${i % 2 ? "#fff3dc" : "#f3b04a"}"/>`; });
  else if (o.style === "braid") back = `<path d="M-20 ${y} C-40 ${y + 30} -34 ${y + 90} -40 ${y + 150}" stroke="${c}" stroke-width="14" fill="none" stroke-linecap="round"/>` + dots(6, (i) => `<circle cx="${f(-31 - i * 1.6)}" cy="${y + 34 + i * 21}" r="3.500" fill="#f3b04a"/>`);
  else if (o.style === "long") back = `<path d="M-6 ${y - 32} C-44 ${y - 26} -40 ${y + 40} -42 ${y + 96} C-26 ${y + 106} -8 ${y + 100} -2 ${y + 86} C-8 ${y + 40} 4 ${y + 10} 4 ${y - 20} Z" fill="${c}"/>`;
  else if (o.style === "short") back = `<path d="M-6 ${y - 32} C-40 ${y - 26} -36 ${y + 20} -32 ${y + 44} C-20 ${y + 50} -10 ${y + 44} -8 ${y + 34} C-8 ${y + 10} 4 ${y + 4} 4 ${y - 20} Z" fill="${c}"/>`;
  front = `<path d="M22 ${y - 12} C24 ${y - 40} -26 ${y - 48} -31 ${y - 6} C-32 ${y + 8} -28 ${y + 18} -21 ${y + 22} C-14 ${y + 12} -14 ${y - 2} -10 ${y - 8} C2 ${y - 12} 12 ${y - 18} 16 ${y - 25} C18 ${y - 20} 21 ${y - 17} 22 ${y - 12} Z" fill="${c}"/>`;
  if (o.bindi !== false) front += `<circle cx="17" cy="${y - 13}" r="2.200" fill="#b3202f"/>`;
  if (o.tikka) front += `<path d="M14 ${y - 28} L17 ${y - 17}" stroke="${GOLD}" stroke-width="1.600"/><circle cx="17" cy="${y - 15}" r="3.200" fill="${GOLD}"/>`;
  return [back, front];
}
function arm(x1, y1, xe, ye, x2, y2, c, skin, w = 21, bangles) {
  const [sk] = SKIN[skin];
  const bx = x2 - xe, by = y2 - ye, L = Math.hypot(bx, by) || 1;
  let s = `<path d="M${x1} ${y1} Q${xe} ${ye} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  s += `<path d="M${f(x2 - (bx / L) * 2)} ${f(y2 - (by / L) * 2)} l${f((bx / L) * 13)} ${f((by / L) * 13)}" stroke="${sk}" stroke-width="11" stroke-linecap="round"/>`;
  if (bangles) s += dots(3, (i) => { const px = x2 + (bx / L) * (3 + i * 3.2), py = y2 + (by / L) * (3 + i * 3.2); return `<path d="M${f(px - (by / L) * 7)} ${f(py + (bx / L) * 7)} L${f(px + (by / L) * 7)} ${f(py - (bx / L) * 7)}" stroke="${i === 1 ? "#c43a4b" : GOLD}" stroke-width="2.200"/>`; });
  return s;
}

/** A woman. dress: "saree" | "lehenga" | "suit" (salwar kameez); pose: "offer" | "fold" | "rest" | "wave" */
export function woman(o) {
  const c = o.cloth, t = o.trim ?? GOLD, d = o.drape ?? light(c, 0.3), sk = o.skin ?? "wheat";
  const [hb, hf] = o.scarf ? ["", ""] : hairW(o);
  let s = `<ellipse cx="4" cy="1" rx="${o.dress === "lehenga" ? 88 : 56}" ry="9" fill="#2a0f1c" opacity="0.22"/>` + hb;
  const poseArm = (front) => {
    if (o.pose === "offer") return front ? arm(-6, -266, 26, -214, 66, -236, o.blouse ?? c, sk, 20, true) : arm(8, -266, 40, -220, 70, -228, dark(o.blouse ?? c, 0.25), sk, 19);
    if (o.pose === "fold") return front ? arm(-10, -266, 2, -206, 34, -250, o.blouse ?? c, sk, 20, true) : arm(8, -262, 26, -214, 37, -248, dark(o.blouse ?? c, 0.25), sk, 18);
    if (o.pose === "wave") return front ? arm(-8, -266, -20, -210, 14, -190, o.blouse ?? c, sk, 20, true) : arm(8, -266, 58, -250, 58, -312, dark(o.blouse ?? c, 0.18), sk, 18, true);
    return front ? arm(-10, -266, -26, -212, 8, -184, o.blouse ?? c, sk, 20, true) : arm(10, -262, 24, -214, 24, -186, dark(o.blouse ?? c, 0.25), sk, 18);
  };
  s += poseArm(false);
  if (o.dress === "lehenga") {
    s += `<path d="M-22 -206 C-40 -140 -78 -60 -90 -10 C-60 4 66 6 96 -10 C82 -64 44 -140 24 -206 Z" fill="${c}"/>`;
    s += [-52, -18, 18, 54].map((x) => `<path d="M${x * 0.22} -200 Q${x * 0.6} -110 ${x} -6" stroke="${dark(c, 0.3)}" stroke-width="3" fill="none" opacity="0.45"/>`).join("");
    s += `<path d="M-84 -32 C-50 -18 62 -18 90 -32 L96 -10 C66 6 -60 4 -90 -10 Z" fill="${t}"/><path d="M-79 -44 C-46 -30 58 -30 85 -44" fill="none" stroke="${t}" stroke-width="3.500"/>`;
    s += dots(13, (i, u) => { const x = -80 + u * 166; return `<circle cx="${f(x)}" cy="${f(-19 + Math.sin(u * Math.PI) * 9)}" r="3" fill="${dark(c, 0.1)}"/>`; });
    s += dots(16, (i) => { const row = i % 3, u = (i * 0.37) % 1; const y = -80 - row * 34, half = 62 - row * 15; return `<circle cx="${f(-half + u * half * 2)}" cy="${y}" r="3.200" fill="${t}" opacity="0.9"/>`; });
    s += `<path d="M-24 -274 C-28 -240 -22 -214 -22 -204 L24 -204 C26 -222 26 -250 22 -274 Q0 -292 -24 -274 Z" fill="${o.blouse ?? dark(c, 0.12)}"/><path d="M-22 -210 L24 -210" stroke="${t}" stroke-width="5"/>`;
  } else if (o.dress === "suit") {
    s += `<path d="M-16 -110 L-14 -10 L2 -10 L4 -110 Z M6 -110 L10 -10 L25 -10 L24 -110 Z" fill="${light(d, 0.2)}"/><path d="M-14 -8 h18 q6 6 -2 8 h-14 Z M9 -8 h18 q8 6 0 8 h-16 Z" fill="${dark(t, 0.3)}"/>`;
    s += `<path d="M-26 -274 C-30 -220 -26 -190 -40 -92 C-16 -82 22 -82 42 -92 C30 -180 28 -230 22 -274 Q-2 -292 -26 -274 Z" fill="${c}"/><path d="M-41 -100 C-16 -90 22 -90 43 -100 L42 -90 C22 -80 -16 -80 -40 -90 Z" fill="${t}"/>`;
    s += `<path d="M4 -272 L4 -190" stroke="${t}" stroke-width="3"/>` + dots(4, (i) => `<circle cx="4" cy="${-258 + i * 18}" r="3" fill="${light(t, 0.4)}"/>`);
  } else {
    // saree: one long column, pleats in front, a border at the hem
    s += `<path d="M-24 -210 C-36 -140 -44 -60 -50 -8 C-20 4 34 4 54 -8 C44 -70 34 -150 26 -210 Z" fill="${c}"/>`;
    s += `<path d="M6 -204 Q14 -100 10 -6 M16 -204 Q28 -100 26 -6 M-4 -204 Q0 -100 -6 -4" stroke="${dark(c, 0.35)}" stroke-width="2.600" fill="none" opacity="0.5"/>`;
    s += `<path d="M-48 -26 C-20 -14 34 -14 51 -26 L54 -8 C34 4 -20 4 -50 -8 Z" fill="${t}"/><path d="M-46 -34 C-18 -22 32 -22 49 -34" fill="none" stroke="${t}" stroke-width="2.600"/>`;
    s += `<path d="M-25 -274 C-28 -244 -24 -218 -24 -204 L26 -204 C27 -224 26 -250 22 -274 Q0 -292 -25 -274 Z" fill="${o.blouse ?? dark(c, 0.25)}"/>`;
    // the pallu crosses the body and falls behind the shoulder
    s += `<path d="M27 -212 C10 -232 -4 -262 -10 -286 C-24 -288 -34 -276 -32 -262 C-26 -238 -4 -206 22 -190 Z" fill="${c}"/><path d="M27 -212 C10 -232 -4 -262 -10 -286" fill="none" stroke="${t}" stroke-width="5"/>`;
    s += `<path d="M-14 -286 C-38 -286 -48 -250 -50 -200 C-52 -160 -58 -130 -62 -108 L-34 -102 C-28 -150 -24 -220 -18 -262 Z" fill="${light(c, 0.1)}"/><path d="M-62 -122 L-33 -116 L-34 -102 L-62 -108 Z" fill="${t}"/>`;
  }
  // necklace
  s += `<path d="M-12 -290 Q4 -262 17 -290" fill="none" stroke="${t}" stroke-width="3"/><circle cx="4" cy="-273" r="3.600" fill="${t}"/>`;
  s += face(o) + (o.scarf ? "" : hf + ear(o, true));
  if (o.scarf) {
    // a headscarf (hijab): wraps the face and falls over the shoulder
    s += `<g transform="translate(0 16)"><path d="M20 -372 C10 -396 -36 -394 -36 -350 C-36 -320 -40 -300 -34 -270 C-14 -256 18 -258 26 -278 C28 -296 20 -308 14 -312 C-4 -308 -16 -322 -14 -346 C-12 -366 8 -372 20 -372 Z" fill="${o.scarf}"/><path d="M-14 -346 C-16 -322 -4 -306 14 -311 M-30 -300 Q-6 -276 24 -284" fill="none" stroke="${dark(o.scarf, 0.3)}" stroke-width="2.600" opacity="0.6"/></g>`;
  }
  if (o.veil) {
    // a dupatta over the hair, falling behind
    s += `<g transform="translate(0 16)"><path d="M12 -380 C-14 -396 -42 -378 -42 -340 C-44 -280 -62 -200 -74 -120 L-36 -104 C-28 -170 -30 -250 -22 -300 C-22 -330 -20 -362 12 -380 Z" fill="${d}" opacity="0.94"/><path d="M12 -380 C-20 -362 -22 -330 -22 -300 C-30 -250 -28 -170 -36 -104" fill="none" stroke="${t}" stroke-width="4"/>` + dots(5, (i) => `<circle cx="${-40 - i * 5}" cy="${-290 + i * 38}" r="3" fill="${t}"/>`) + `</g>`;
  } else if (o.dress === "suit" || o.dress === "lehenga") {
    s += `<path d="M-22 -286 C-34 -270 -40 -200 -56 -130 L-34 -124 C-22 -190 -16 -250 -6 -282 Z" fill="${d}"/><path d="M-56 -130 L-34 -124" stroke="${t}" stroke-width="4"/>`;
  }
  s += poseArm(true);
  if (o.hold) s += o.hold;
  return s;
}

/** A man. dress: "sherwani" | "kurta" | "suit"; hat: "safa" | "pagri" | "topi" | none */
export function man(o) {
  const c = o.cloth, t = o.trim ?? GOLD, sk = o.skin ?? "wheat", h = o.hair ?? "#22130f", y = -330;
  let s = `<ellipse cx="4" cy="1" rx="52" ry="9" fill="#2a0f1c" opacity="0.22"/>`;
  const sleeve = o.sleeve ?? c;
  const A = {
    offer: [[-8, -262, 24, -208, 64, -232], [12, -262, 42, -214, 70, -226]],
    fold: [[-12, -262, 2, -204, 34, -250], [12, -262, 28, -212, 37, -247]],
    rest: [[-20, -262, -38, -214, -22, -166], [20, -262, 32, -214, 30, -168]],
    wave: [[-20, -262, -38, -214, -22, -166], [18, -262, 62, -250, 60, -312]],
    hold: [[-14, -262, -14, -206, 26, -206], [16, -262, 34, -214, 34, -204]],
  }[o.pose ?? "rest"];
  s += arm(...A[1], dark(sleeve, 0.22), sk, 21);
  // legs and shoes
  const leg = o.legs ?? "#f3e4cb";
  s += `<path d="M-28 -176 L-19 -10 L-1 -10 L3 -176 Z" fill="${leg}"/><path d="M0 -176 L8 -10 L26 -10 L29 -176 Z" fill="${dark(leg, 0.12)}"/>`;
  s += `<path d="M-21 -12 h20 q14 6 12 12 h-32 Z M6 -12 h20 q14 6 12 12 h-32 Z" fill="${o.shoes ?? "#7a3d22"}"/>`;
  const long = o.dress !== "suit";
  const hem = o.dress === "sherwani" ? -78 : o.dress === "kurta" ? -96 : -164;
  s += `<path d="M-32 -270 C-38 -220 -34 -180 -${long ? 38 : 32} ${hem} C-14 ${hem + 9} 18 ${hem + 9} ${long ? 38 : 32} ${hem} C32 -180 34 -224 28 -270 C16 -290 -18 -290 -32 -270 Z" fill="${c}"/>`;
  s += `<path d="M-20 -200 Q-22 -140 -24 ${hem + 4} M20 -200 Q24 -140 24 ${hem + 4}" stroke="${dark(c, 0.35)}" stroke-width="2.600" fill="none" opacity="0.4"/>`;
  if (o.dress === "sherwani") {
    s += `<path d="M6 -282 L6 ${hem + 7}" stroke="${t}" stroke-width="7"/>` + dots(7, (i) => `<circle cx="6" cy="${-262 + i * 20}" r="2.800" fill="${light(t, 0.6)}"/>`);
    s += `<path d="M-37 ${hem - 6} C-14 ${hem + 3} 18 ${hem + 3} 37 ${hem - 6}" stroke="${t}" stroke-width="5" fill="none"/>`;
    s += dots(12, (i) => `<circle cx="${i % 2 ? 22 : -18}" cy="${-250 + i * 13}" r="2.200" fill="${t}" opacity="0.8"/>`);
    if (o.stole) s += `<path d="M-30 -278 C-34 -230 -40 -180 -40 -120 L-20 -118 C-18 -180 -14 -240 -12 -286 Z" fill="${o.stole}"/><path d="M-40 -128 L-20 -126" stroke="${t}" stroke-width="5"/>`;
  } else if (o.dress === "kurta") {
    s += `<path d="M6 -280 L6 -214" stroke="${dark(c, 0.3)}" stroke-width="2.600"/>` + dots(3, (i) => `<circle cx="6" cy="${-262 + i * 18}" r="2.600" fill="${t}"/>`);
    if (o.jacket) s += `<path d="M-32 -270 C-38 -230 -36 -200 -36 -166 C-20 -160 -4 -160 3 -162 L5 -284 C-10 -290 -26 -282 -32 -270 Z M9 -284 L9 -162 C18 -160 28 -162 34 -166 C34 -200 34 -240 28 -270 C24 -278 16 -283 9 -284 Z" fill="${o.jacket}"/>` + dots(5, (i) => `<circle cx="3" cy="${-262 + i * 22}" r="2.600" fill="${t}"/>`) + `<path d="M16 -244 h11" stroke="#f6e3c0" stroke-width="4"/>`;
  } else {
    s += `<path d="M-8 -284 L8 -214 L18 -284 Z" fill="#fbf3e6"/><path d="M6 -276 l7 0 l2 40 l-5 12 l-6 -12 Z" fill="${o.tie ?? "#9b2d40"}"/><path d="M-10 -286 L6 -210 L-6 -230 L-18 -262 Z M18 -286 L12 -210 L22 -236 L27 -262 Z" fill="${dark(c, 0.3)}"/><circle cx="8" cy="-198" r="2.600" fill="${light(c, 0.5)}"/>`;
  }
  s += face(o);
  if (o.beard) s += `<path d="M-14 ${y + 10} C-12 ${y + 34} 0 ${y + 48} 14 ${y + 45} C24 ${y + 42} 27 ${y + 30} 27 ${y + 20} C22 ${y + 16} 16 ${y + 15} 11 ${y + 18} C4 ${y + 22} -4 ${y + 18} -7 ${y + 6} Z" fill="${o.beardColor ?? h}"/><path d="M13 ${y + 22} q5 3 9 0" fill="none" stroke="#c5705c" stroke-width="2.600" stroke-linecap="round"/>`;
  if (o.moustache) s += `<path d="M10 ${y + 18} q7 -5 17 0 q-8 4 -17 0 Z" fill="${o.beardColor ?? h}"/>`;
  if (!o.hat) s += `<path d="M22 ${y - 10} C28 ${y - 40} -22 ${y - 50} -30 ${y - 12} C-31 ${y + 4} -26 ${y + 12} -19 ${y + 14} C-14 ${y + 6} -14 ${y - 2} -9 ${y - 9} C4 ${y - 8} 16 ${y - 12} 22 ${y - 10} Z" fill="${h}"/>`;
  s += ear(o, false);
  if (o.glasses) s += `<rect x="6" y="${y - 3}" width="16" height="11" rx="4" fill="none" stroke="#3a2a24" stroke-width="2"/><path d="M6 ${y + 1} L-8 ${y - 1}" stroke="#3a2a24" stroke-width="2"/>`;
  if (o.hat === "safa" || o.hat === "pagri") {
    const q = o.hatColor ?? "#d8802b", tall = o.hat === "pagri" ? 0 : 4;
    s += `<path d="M27 ${y - 10} C34 ${y - 46 - tall} -4 ${y - 62 - tall} -26 ${y - 40} C-40 ${y - 28} -36 ${y - 4} -26 ${y + 3} C-14 ${y - 8} 10 ${y - 16} 27 ${y - 10} Z" fill="${q}"/>`;
    s += `<path d="M26 ${y - 14} C10 ${y - 24} -14 ${y - 18} -30 ${y - 2} M25 ${y - 24} C10 ${y - 36} -16 ${y - 32} -34 ${y - 14} M20 ${y - 36} C6 ${y - 46} -14 ${y - 46} -30 ${y - 30}" fill="none" stroke="${dark(q, 0.3)}" stroke-width="2.600" opacity="0.6"/>`;
    if (o.hat === "safa") s += `<path d="M-28 ${y - 4} C-44 ${y + 20} -40 ${y + 60} -48 ${y + 104} L-26 ${y + 104} C-24 ${y + 60} -20 ${y + 20} -22 ${y} Z" fill="${light(q, 0.12)}"/><path d="M14 ${y - 50} q6 -18 16 -22 q-2 14 -10 24 Z" fill="${GOLD}"/><circle cx="16" cy="${y - 42}" r="5" fill="${GOLD}"/><circle cx="16" cy="${y - 42}" r="2.200" fill="#a3182c"/>`;
  }
  if (o.hat === "topi") s += `<path d="M20 ${y - 14} C20 ${y - 44} -26 ${y - 46} -28 ${y - 8} Q-2 ${y - 20} 20 ${y - 14} Z" fill="#fbf2e2"/><path d="M20 ${y - 17} Q-2 ${y - 24} -28 ${y - 11}" fill="none" stroke="#d9c39c" stroke-width="3"/><path d="M-28 ${y - 8} C-30 ${y + 4} -26 ${y + 12} -19 ${y + 14} C-14 ${y + 6} -14 ${y - 4} -12 ${y - 14} Z" fill="${h}"/>`;
  s += arm(...A[0], sleeve, sk, 22);
  if (o.hold) s += o.hold;
  return s;
}

/** Place a figure: x, y of the feet, height in scene units, flip = facing left. */
export const at = (inner, x, y, height = 200, flip = false) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f((height / 400) * 1000) / 1000 * (flip ? -1 : 1)} ${f((height / 400) * 1000) / 1000})">${inner}</g>`;

// ---------- flowers, lamps ------------------------------------------------------------------------------------
export function marigold(x, y, r, c = "#ef9f2f", seed = 1) {
  const R = rng(seed * 7919 + Math.round(x * 13 + y * 7));
  let s = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${dark(c, 0.16)}"/>`;
  for (const [k, rr, n] of [[0.78, 0.4, 9], [0.5, 0.34, 7], [0.2, 0.28, 4]]) {
    const o = R() * 6.28;
    for (let i = 0; i < n; i++) { const a = o + (i / n) * 6.283; s += `<circle cx="${f(x + Math.cos(a) * r * k)}" cy="${f(y + Math.sin(a) * r * k)}" r="${f(r * rr)}" fill="${mix(c, k > 0.6 ? "#d9731c" : "#ffd36a", 0.18 + R() * 0.32)}"/>`; }
  }
  return s;
}
/** A string of marigolds along a sagging line. */
export function garland(x1, y1, x2, y2, sag, r, seed = 1, colours = ["#f0a22f", "#e5771f", "#f6bf4a"]) {
  const L = Math.hypot(x2 - x1, y2 - y1) + sag * 1.4, n = Math.max(3, Math.round(L / (r * 1.62)));
  let s = "";
  for (let i = 0; i <= n; i++) { const u = i / n, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u + sag * 4 * u * (1 - u); s += marigold(x, y, r, colours[i % colours.length], seed + i); }
  return s;
}
export function strand(x, y, n, r, seed = 1, colours = ["#f0a22f", "#f7e9c8", "#e5771f"]) {
  let s = `<path d="M${x} ${y} v${f(n * r * 1.7 + r)}" stroke="#8a5a22" stroke-width="${f(r * 0.2)}"/>`;
  for (let i = 0; i < n; i++) s += marigold(x, y + r + i * r * 1.7, r, colours[i % colours.length], seed + i);
  return s + `<path d="M${f(x)} ${f(y + n * r * 1.7 + r * 0.6)} q${f(-r * 0.9)} ${f(r * 1.6)} 0 ${f(r * 2.9)} q${f(r * 0.9)} ${f(-r * 1.3)} 0 ${f(-r * 2.9)} Z" fill="#5f8f5b"/>`;
}
export function mangoLeaf(x, y, len, rot = 0, c = "#4f8557") {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M0 0 C${f(-len * 0.26)} ${f(len * 0.3)} ${f(-len * 0.2)} ${f(len * 0.72)} 0 ${f(len)} C${f(len * 0.2)} ${f(len * 0.72)} ${f(len * 0.26)} ${f(len * 0.3)} 0 0 Z" fill="${c}"/><path d="M0 ${f(len * 0.06)} L0 ${f(len * 0.9)}" stroke="${dark(c, 0.35)}" stroke-width="${f(len * 0.035)}" opacity="0.7"/></g>`;
}
/** A clay lamp. glow = strength of the light around it. */
export function diya(x, y, w, glow = 0.6) {
  const h = w * 0.36;
  return `<g transform="translate(${f(x)} ${f(y)})">` +
    (glow ? `<circle cy="${f(-w * 0.35)}" r="${f(w * 1.7)}" fill="url(#glow)" opacity="${glow}"/>` : "") +
    `<path d="M0 ${f(-w * 0.95)} C${f(-w * 0.2)} ${f(-w * 0.55)} ${f(-w * 0.17)} ${f(-w * 0.28)} 0 ${f(-w * 0.18)} C${f(w * 0.17)} ${f(-w * 0.28)} ${f(w * 0.2)} ${f(-w * 0.55)} 0 ${f(-w * 0.95)} Z" fill="#f59a23"/><path d="M0 ${f(-w * 0.66)} C${f(-w * 0.09)} ${f(-w * 0.45)} ${f(-w * 0.09)} ${f(-w * 0.3)} 0 ${f(-w * 0.22)} C${f(w * 0.09)} ${f(-w * 0.3)} ${f(w * 0.09)} ${f(-w * 0.45)} 0 ${f(-w * 0.66)} Z" fill="#fff1c2"/>` +
    `<path d="M${f(-w * 0.5)} ${f(-h * 0.42)} C${f(-w * 0.42)} ${f(h * 0.9)} ${f(w * 0.42)} ${f(h * 0.9)} ${f(w * 0.5)} ${f(-h * 0.42)} Z" fill="#b1502f"/><ellipse cy="${f(-h * 0.42)}" rx="${f(w * 0.5)}" ry="${f(h * 0.26)}" fill="#7d3220"/><ellipse cy="${f(-h * 0.4)}" rx="${f(w * 0.38)}" ry="${f(h * 0.16)}" fill="#f0b24a"/><path d="M${f(-w * 0.34)} ${f(h * 0.22)} q${f(w * 0.34)} ${f(h * 0.3)} ${f(w * 0.68)} 0" fill="none" stroke="#f4cf8d" stroke-width="${f(w * 0.045)}" stroke-dasharray="${f(w * 0.05)} ${f(w * 0.05)}"/></g>`;
}
export function lotus(x, y, w, c = "#e88fa0") {
  const p = (rot, l, wd, col) => `<path transform="rotate(${rot})" d="M0 0 C${f(-wd)} ${f(-l * 0.4)} ${f(-wd * 0.7)} ${f(-l * 0.8)} 0 ${f(-l)} C${f(wd * 0.7)} ${f(-l * 0.8)} ${f(wd)} ${f(-l * 0.4)} 0 0 Z" fill="${col}"/>`;
  return `<g transform="translate(${f(x)} ${f(y)})">` + [-72, 72].map((a) => p(a, w * 0.62, w * 0.17, dark(c, 0.12))).join("") + [-46, 46].map((a) => p(a, w * 0.66, w * 0.18, c)).join("") + [-22, 22].map((a) => p(a, w * 0.68, w * 0.18, light(c, 0.22))).join("") + p(0, w * 0.7, w * 0.17, light(c, 0.45)) + `</g>`;
}
export const pad = (x, y, w, c = "#4b7d5e") => `<path d="M${f(x)} ${f(y)} L${f(x + w * 0.36)} ${f(y - w * 0.12)} A${f(w * 0.5)} ${f(w * 0.17)} 0 1 0 ${f(x + w * 0.49)} ${f(y + w * 0.02)} Z" fill="${c}"/>`;

export const GRAIN = (id = "grain", a = 0.16, freq = 0.8) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="8" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.16  0 0 0 0 0.12  0.9 0.9 0 0 -0.78"/><feComponentTransfer><feFuncA type="linear" slope="${a}"/></feComponentTransfer></filter>`;
export const WOBBLE = (id = "wob", scale = 3, freq = 0.03) => `<filter id="${id}" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
export const GLOW = `<radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.95"/><stop offset="0.35" stop-color="#ffb54d" stop-opacity="0.4"/><stop offset="1" stop-color="#ffb54d" stop-opacity="0"/></radialGradient>`;
