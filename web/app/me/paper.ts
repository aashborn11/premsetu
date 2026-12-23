// The paper that the biodata and kundali pictures are drawn on, in the browser: cream, a double gold edge and the
// marigold garland across the top. Drawn on the phone for every language, because the phone joins Hindi letters
// correctly and can read any photo (a server renderer could do neither), and nothing leaves the phone until the
// person shares the picture.

export const W = 1080, PAD = 88;
export const INK = "#2e1e1a", MUTED = "#6b564c", ROSE = "#8e2a3b", GOLD = "#c8922e", AMBER = "#7a4a08", LINE = "#ecd9c0", CREAM = "#fff9f1", BLUSH = "#fdeee6";

export type Paper = {
  c: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  /** Text font. */ f: (size: number, bold?: boolean) => string;
  /** Heading font, the same as the site's. */ d: (size: number) => string;
  /** The face for people's own words. */ q: (size: number) => string;
};

export function load(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}

/** Splits text into lines that fit, at spaces (Hindi and English both break at spaces). */
export function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, limit = 99): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= max || !line) line = next;
    else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  if (out.length > limit) { out.length = limit; out[limit - 1] = `${out[limit - 1]!.replace(/\s*\S*$/, "")}…`; }
  return out;
}

/** A canvas ready for measuring. `sample` is the text to load the fonts for. */
export async function startPaper(sample: string): Promise<Paper> {
  const sans = getComputedStyle(document.body).fontFamily;
  const h = document.querySelector("h1");
  const display = h ? getComputedStyle(h).fontFamily : sans, weight = h ? getComputedStyle(h).fontWeight : "600";
  // The face used for people's own words on the site; read from a throwaway element because it lives in a class.
  const el = document.body.appendChild(document.createElement("span"));
  el.className = "font-words";
  const own = getComputedStyle(el).fontFamily;
  el.remove();
  const f = (size: number, bold = false) => `${bold ? 700 : 400} ${size}px ${sans}`;
  const d = (size: number) => `${weight} ${size}px ${display}`; // the heading face has one weight: asking for more gives a smeared fake bold
  const q = (size: number) => `400 ${size}px ${own}`;
  await Promise.all([f(28), f(28, true), d(60), q(30)].map((x) => document.fonts.load(x, sample).catch(() => [])));
  await document.fonts.ready;
  const c = document.createElement("canvas");
  c.width = W;
  const ctx = c.getContext("2d")!;
  return { c, ctx, f, d, q };
}

/** Sizes the canvas and paints the sheet. Everything measured before this stays valid; fonts and colours reset. */
export async function paintSheet({ c, ctx }: Paper, H: number) {
  c.height = H;
  ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 0, 40, W / 2, 0, 760);
  glow.addColorStop(0, "#fde6d6"); glow.addColorStop(1, "rgba(253,230,214,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 760);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(24, 24, W - 48, H - 48, 30); ctx.clip();
  const tile = await load("/art/scenes/toran.webp");
  const tw = (W - 48) / 3, th = (tw * 96) / 336;
  if (tile) for (let i = 0; i < 3; i++) ctx.drawImage(tile, 24 + i * tw, 26, tw + 0.5, th);
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(24, 24, W - 48, H - 48, 30); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.roundRect(36, 36, W - 72, H - 72, 22); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.textBaseline = "top"; ctx.textAlign = "left";
}

/** A small gold diamond, as on printed biodata. */
export function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r = 7) {
  ctx.fillStyle = "#e3a23a"; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
}

/** The word at the top centre, between two gold lines. */
export function sheetTitle({ ctx, d }: Paper, text: string, y: number) {
  ctx.font = d(34); ctx.fillStyle = ROSE; ctx.textAlign = "center"; ctx.fillText(text, W / 2, y);
  const half = ctx.measureText(text).width / 2 + 28;
  ctx.fillStyle = GOLD;
  ctx.fillRect(W / 2 - half - 130, y + 20, 118, 2); ctx.fillRect(W / 2 + half + 12, y + 20, 118, 2);
  diamond(ctx, W / 2 - half, y + 21); diamond(ctx, W / 2 + half, y + 21);
  ctx.textAlign = "left";
}

/** The foot of the sheet: the emblem, the name and one quiet line. `right` keeps clear of whatever sits on the left. */
export async function sheetFoot({ ctx, f, d }: Paper, H: number, brand: string, line: string) {
  const emblem = await load("/brand/emblem-288.webp");
  const y = H - 132;
  ctx.textAlign = "right";
  ctx.fillStyle = "#5a2236"; ctx.font = d(34); ctx.fillText(brand, W - PAD, y);
  const w = ctx.measureText(brand).width;
  if (emblem) ctx.drawImage(emblem, W - PAD - w - 82, y - 14, 68, (68 * emblem.height) / emblem.width);
  ctx.fillStyle = MUTED; ctx.font = f(21); ctx.fillText(line, W - PAD, y + 48);
  ctx.textAlign = "left";
}

export const toPng = (c: HTMLCanvasElement) => new Promise<Blob | null>((ok) => c.toBlob((b) => ok(b), "image/png"));

/** Hands a picture to the phone's share sheet (WhatsApp is one tap from there), or downloads it where sharing files is not possible. */
export async function shareBlob(blob: Blob, file: string) {
  const f = new File([blob], file, { type: "image/png" });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); } catch { /* closed the sheet */ }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = file;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
