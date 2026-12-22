"use client";

import { useState } from "react";
import { ImageDown } from "lucide-react";
import { shareBlob, wrap } from "../biodata/canvas-image";
import { housePlaces } from "@/lib/astro/houses";

/** The kundali picture's content, already in Hindi: worked out on the server, drawn on the phone. */
export type KundaliPicture = {
  brand: string; title: string; name: string; sub: string;
  /** Sign number shown in each house, house 1 first. */
  signs: number[]; houses: string[][]; asc: string | null;
  facts: [string, string][]; footer: string;
};

const W = 1080, PAD = 64, C = 680;
const INK = "#2e1e1a", MUTED = "#6b564c", ROSE = "#8e2a3b", GOLD = "#c8922e", LINE = "#f0e2d2";
// North Indian chart: [x, y] of each house's label area in a 300 × 300 box (same as the page's drawing).
const SPOT: [number, number][] = [
  [150, 80], [75, 36], [36, 75], [80, 150], [36, 225], [75, 266], [150, 222], [225, 266], [264, 225], [222, 150], [264, 75], [225, 36],
];

async function draw(d: KundaliPicture): Promise<Blob | null> {
  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily;
  const f = (size: number, bold = false) => `${bold ? 700 : 400} ${size}px ${family}`;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  const H = 56 + 60 + (d.name ? 70 : 0) + 50 + C + 40 + d.facts.length * 52 + 110;
  c.width = W; c.height = H;
  ctx.fillStyle = "#fff9f1"; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "top";

  ctx.fillStyle = "#5a2236"; ctx.font = f(32, true); ctx.fillText(d.brand, PAD, 52);
  ctx.fillStyle = ROSE; ctx.font = f(26, true); ctx.textAlign = "right"; ctx.fillText(d.title, W - PAD, 56);
  ctx.textAlign = "center";
  let y = 136;
  if (d.name) { ctx.fillStyle = INK; ctx.font = f(52, true); ctx.fillText(d.name, W / 2, y); y += 70; }
  ctx.fillStyle = MUTED; ctx.font = f(28); ctx.fillText(d.sub, W / 2, y); y += 56;

  // The chart: frame, both diagonals, and the inner diamond.
  const x0 = (W - C) / 2, s = C / 300;
  ctx.fillStyle = "#fffaf0"; ctx.fillRect(x0, y, C, C);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.strokeRect(x0, y, C, C);
  ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x0 + C, y + C); ctx.moveTo(x0 + C, y); ctx.lineTo(x0, y + C);
  ctx.moveTo(x0 + C / 2, y); ctx.lineTo(x0 + C, y + C / 2); ctx.lineTo(x0 + C / 2, y + C); ctx.lineTo(x0, y + C / 2); ctx.closePath();
  ctx.stroke();
  SPOT.forEach(([hx, hy], h) => {
    const items = d.houses[h] ?? [];
    const place = housePlaces(h, items.length, hx, hy);
    // housePlaces gives text baselines in the 300 box; this canvas draws from the top of the text.
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = MUTED; ctx.font = f(22);
    ctx.fillText(String(d.signs[h]), x0 + place.label[0] * s, y + place.label[1] * s);
    items.forEach((it, i) => {
      ctx.fillStyle = it === d.asc ? ROSE : INK; ctx.font = f(26, true);
      ctx.fillText(it, x0 + place.items[i]![0] * s, y + place.items[i]![1] * s);
    });
    ctx.textBaseline = "top";
  });
  y += C + 40;

  ctx.textAlign = "left";
  // One fact per row, so long ones (the running dasha) fit.
  d.facts.forEach(([label, value], i) => {
    const ry = y + i * 52;
    ctx.fillStyle = MUTED; ctx.font = f(24); ctx.fillText(wrap(ctx, label, 250, 1)[0] ?? "", PAD, ry + 10);
    ctx.fillStyle = INK; ctx.font = f(24, true); ctx.fillText(wrap(ctx, value, W - PAD * 2 - 270, 1)[0] ?? "", PAD + 270, ry + 10);
    ctx.fillStyle = LINE; ctx.fillRect(PAD, ry + 50, W - PAD * 2, 1);
  });

  ctx.fillStyle = MUTED; ctx.font = f(21); ctx.fillText(d.footer, PAD, H - 52);
  return new Promise((ok) => c.toBlob((b) => ok(b), "image/png"));
}

export function CanvasKundaliButton({ data, label, busy, className }: { data: KundaliPicture; label: string; busy: string; className?: string }) {
  const [working, setWorking] = useState(false);
  async function go() {
    setWorking(true);
    try {
      const blob = await draw(data);
      if (blob) await shareBlob(blob, "kundali.png");
    } finally { setWorking(false); }
  }
  return (
    <button type="button" className={className} onClick={go} disabled={working} aria-busy={working}>
      <ImageDown size={18} aria-hidden="true" />{working ? busy : label}
    </button>
  );
}
