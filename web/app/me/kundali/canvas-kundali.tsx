"use client";

import { PictureButton } from "../picture-button";
import { GOLD, INK, LINE, MUTED, PAD, ROSE, W, paintSheet, sheetFoot, sheetTitle, startPaper, toPng, wrap } from "../paper";
import { housePlaces } from "@/lib/astro/houses";

/** The kundali picture's content, already in the reader's language: worked out on the server, drawn on the phone. */
export type KundaliPicture = {
  brand: string; title: string; name: string; sub: string;
  /** Sign number shown in each house, house 1 first. */
  signs: number[]; houses: string[][]; asc: string | null;
  facts: [string, string][]; footer: string;
};

const C = 700;
// North Indian chart: [x, y] of each house's label area in a 300 × 300 box (same as the page's drawing).
const SPOT: [number, number][] = [
  [150, 80], [75, 36], [36, 75], [80, 150], [36, 225], [75, 266], [150, 222], [225, 266], [264, 225], [222, 150], [264, 75], [225, 36],
];

async function draw(d: KundaliPicture): Promise<Blob | null> {
  const p = await startPaper(`${d.name}${d.title}${d.sub}`);
  const { ctx, f } = p;
  const inner = W - PAD * 2;
  ctx.font = p.d(58);
  const name = d.name ? wrap(ctx, d.name, inner, 2) : [];
  ctx.font = f(25, true);
  const values = d.facts.map(([, v]) => wrap(ctx, v, inner - 320, 2)); // the running dasha can need two lines
  const H = 232 + name.length * 68 + 64 + C + 50 + values.reduce((h, v) => h + 20 + v.length * 34, 0) + 190;
  await paintSheet(p, H);
  sheetTitle(p, d.title, 158);

  let y = 232;
  ctx.textAlign = "center";
  ctx.fillStyle = INK; ctx.font = p.d(58);
  for (const l of name) { ctx.fillText(l, W / 2, y); y += 68; }
  ctx.fillStyle = MUTED; ctx.font = f(28); ctx.fillText(d.sub, W / 2, y + 4); y += 64;

  // The chart: a gold frame around the frame, both diagonals, and the inner diamond.
  const x0 = (W - C) / 2, s = C / 300;
  ctx.fillStyle = "#fffdf6"; ctx.fillRect(x0, y, C, C);
  ctx.fillStyle = "#fdeed3"; ctx.beginPath();
  ctx.moveTo(x0 + C / 2, y); ctx.lineTo(x0 + (3 * C) / 4, y + C / 4); ctx.lineTo(x0 + C / 2, y + C / 2); ctx.lineTo(x0 + C / 4, y + C / 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.strokeRect(x0 - 10, y - 10, C + 20, C + 20);
  ctx.lineWidth = 4; ctx.strokeRect(x0, y, C, C);
  ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x0 + C, y + C); ctx.moveTo(x0 + C, y); ctx.lineTo(x0, y + C);
  ctx.moveTo(x0 + C / 2, y); ctx.lineTo(x0 + C, y + C / 2); ctx.lineTo(x0 + C / 2, y + C); ctx.lineTo(x0, y + C / 2); ctx.closePath();
  ctx.stroke();
  // housePlaces gives text baselines in the 300 box.
  ctx.textBaseline = "alphabetic";
  SPOT.forEach(([hx, hy], h) => {
    const items = d.houses[h] ?? [];
    const place = housePlaces(h, items.length, hx, hy);
    ctx.fillStyle = MUTED; ctx.font = f(22);
    ctx.fillText(String(d.signs[h]), x0 + place.label[0] * s, y + place.label[1] * s);
    items.forEach((it, i) => {
      ctx.fillStyle = it === d.asc ? ROSE : INK; ctx.font = f(28, true);
      ctx.fillText(it, x0 + place.items[i]![0] * s, y + place.items[i]![1] * s);
    });
  });
  ctx.textBaseline = "top"; ctx.textAlign = "left";
  y += C + 50;

  // One fact per row, so long ones (the running dasha) fit.
  let ry = y;
  d.facts.forEach(([label], i) => {
    ctx.fillStyle = MUTED; ctx.font = f(25); ctx.fillText(wrap(ctx, label, 300, 1)[0] ?? "", PAD, ry + 10);
    ctx.fillStyle = INK; ctx.font = f(25, true); values[i]!.forEach((l, k) => ctx.fillText(l, PAD + 320, ry + 10 + k * 34));
    ry += 20 + values[i]!.length * 34;
    ctx.fillStyle = LINE; ctx.fillRect(PAD, ry - 3, inner, 1);
  });

  await sheetFoot(p, H, d.brand, d.footer);
  return toPng(p.c);
}

export function KundaliPictureButton({ data, ...rest }: { data: KundaliPicture; file: string; label: string; busy: string; failed: string; className?: string }) {
  return <PictureButton draw={() => draw(data)} {...rest} />;
}
