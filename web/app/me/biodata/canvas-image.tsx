"use client";

import { useState } from "react";
import { ImageDown } from "lucide-react";

/** What the picture shows: the same facts as the biodata page, already in the reader's language. */
export type BioPicture = {
  name: string; sub: string; phone: string | null; id: string; about: string | null;
  prompt: { q: string; a: string } | null; groups: { title: string; rows: [string, string][] }[];
  photo: string | null; initials: string; tone: readonly [string, string]; qr: string;
  brand: string; biodata: string; scan: string; footer: string;
};

const W = 1080, PAD = 64;
const INK = "#2e1e1a", MUTED = "#6b564c", ROSE = "#8e2a3b", LINE = "#f0e2d2";

function load(src: string): Promise<HTMLImageElement | null> {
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

/**
 * Draws the biodata picture in the browser. Used for Hindi: the phone itself joins Devanagari letters correctly,
 * which the server's picture renderer cannot. Nothing leaves the phone until the person shares the picture.
 */
async function draw(d: BioPicture): Promise<Blob | null> {
  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily;
  const f = (size: number, bold = false) => `${bold ? 700 : 400} ${size}px ${family}`;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  const colW = (W - PAD * 2 - 40) / 2;

  // First pass: measure, so the picture is exactly as tall as its content.
  ctx.font = f(28);
  const about = d.about ? wrap(ctx, d.about, W - PAD * 2, 6) : [];
  ctx.font = f(26);
  const promptLines = d.prompt ? wrap(ctx, d.prompt.a, W - PAD * 2 - 52, 4) : [];
  ctx.font = f(25, true);
  const rowH = (v: string) => Math.max(1, wrap(ctx, v, colW - 200).length) * 34 + 18;
  const groupsH = d.groups.reduce((h, g) => {
    let gh = 40;
    for (let i = 0; i < g.rows.length; i += 2) gh += Math.max(rowH(g.rows[i]![1]), g.rows[i + 1] ? rowH(g.rows[i + 1]![1]) : 0);
    return h + gh + 24;
  }, 0);
  const H = Math.max(1350, Math.ceil(56 + 60 + 40 + 280 + (about.length ? 30 + about.length * 41 : 0) + 30 + groupsH
    + (d.prompt ? 30 + 36 + promptLines.length * 37 + 44 : 0) + 80));

  c.width = W; c.height = H;
  ctx.fillStyle = "#fff9f1"; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "top";

  // Header: brand on the left, BIODATA on the right.
  ctx.fillStyle = "#5a2236"; ctx.font = f(32, true); ctx.fillText(d.brand, PAD, 56);
  ctx.fillStyle = ROSE; ctx.font = f(26, true); ctx.textAlign = "right"; ctx.fillText(d.biodata, W - PAD, 60); ctx.textAlign = "left";

  // Photo (or initials), name, age and place, ID, QR.
  let y = 136;
  const [photo, qr] = await Promise.all([d.photo ? load(d.photo) : null, load(d.qr)]);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(PAD, y, 220, 260, 28); ctx.clip();
  if (photo) {
    const s = Math.max(220 / photo.width, 260 / photo.height);
    ctx.drawImage(photo, PAD + (220 - photo.width * s) / 2, y + (260 - photo.height * s) / 2, photo.width * s, photo.height * s);
  } else {
    ctx.fillStyle = d.tone[0]; ctx.fillRect(PAD, y, 220, 260);
    ctx.fillStyle = d.tone[1]; ctx.font = f(96, true); ctx.textAlign = "center"; ctx.fillText(d.initials, PAD + 110, y + 80); ctx.textAlign = "left";
  }
  ctx.restore();
  const tx = PAD + 260, tw = W - PAD - 190 - tx;
  ctx.fillStyle = INK; ctx.font = f(56, true);
  const nameLines = wrap(ctx, d.name, tw, 2);
  nameLines.forEach((l, i) => ctx.fillText(l, tx, y + 20 + i * 64));
  let ty = y + 20 + nameLines.length * 64 + 8;
  ctx.fillStyle = MUTED; ctx.font = f(30);
  for (const l of wrap(ctx, d.sub, tw, 2)) { ctx.fillText(l, tx, ty); ty += 40; }
  if (d.phone) { ctx.fillStyle = INK; ctx.font = f(30, true); ctx.fillText(d.phone, tx, ty + 4); ty += 44; }
  ctx.fillStyle = MUTED; ctx.font = f(24); ctx.fillText(d.id, tx, ty + 6);
  if (qr) ctx.drawImage(qr, W - PAD - 150, y + 20, 150, 150);
  ctx.font = f(18); ctx.textAlign = "right"; wrap(ctx, d.scan, 190, 2).forEach((l, k) => ctx.fillText(l, W - PAD, y + 180 + k * 24)); ctx.textAlign = "left";
  y += 296;
  ctx.fillStyle = LINE; ctx.fillRect(PAD, y, W - PAD * 2, 2);
  y += 30;

  if (about.length) {
    ctx.fillStyle = INK; ctx.font = f(28);
    for (const l of about) { ctx.fillText(l, PAD, y); y += 41; }
    y += 30;
  }

  // Fact groups, two columns of label and value.
  for (const g of d.groups) {
    ctx.fillStyle = ROSE; ctx.font = f(24, true); ctx.fillText(g.title, PAD, y); y += 40;
    for (let i = 0; i < g.rows.length; i += 2) {
      let h = 0;
      for (const [j, x] of [[0, PAD], [1, PAD + colW + 40]] as const) {
        const row = g.rows[i + j];
        if (!row) continue;
        ctx.fillStyle = MUTED; ctx.font = f(24);
        wrap(ctx, row[0], 186, 2).forEach((l, k) => ctx.fillText(l, x, y + 8 + k * 30));
        ctx.fillStyle = INK; ctx.font = f(25, true);
        const lines = wrap(ctx, row[1], colW - 200);
        lines.forEach((l, k) => ctx.fillText(l, x + 196, y + 8 + k * 34));
        h = Math.max(h, rowH(row[1]));
      }
      ctx.fillStyle = LINE;
      ctx.fillRect(PAD, y + h - 1, colW, 1);
      if (g.rows[i + 1]) ctx.fillRect(PAD + colW + 40, y + h - 1, colW, 1);
      y += h;
    }
    y += 24;
  }

  if (d.prompt) {
    y += 6;
    const boxH = 36 + promptLines.length * 37 + 34;
    ctx.fillStyle = "#f3ecfa"; ctx.beginPath(); ctx.roundRect(PAD, y, W - PAD * 2, boxH, 22); ctx.fill();
    ctx.fillStyle = ROSE; ctx.font = f(22, true); ctx.fillText(d.prompt.q, PAD + 26, y + 20);
    ctx.fillStyle = INK; ctx.font = f(26);
    promptLines.forEach((l, k) => ctx.fillText(l, PAD + 26, y + 56 + k * 37));
  }

  ctx.fillStyle = MUTED; ctx.font = f(22); ctx.fillText(d.footer, PAD, H - 56);
  return new Promise((ok) => c.toBlob((b) => ok(b), "image/png"));
}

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

/** Same as the server picture button, but drawn on the phone. */
export function CanvasImageButton({ data, file, label, busy, className = "btn btn-primary" }: { data: BioPicture; file: string; label: string; busy: string; className?: string }) {
  const [working, setWorking] = useState(false);
  async function go() {
    setWorking(true);
    try {
      const blob = await draw(data);
      if (blob) await shareBlob(blob, file);
    } finally {
      setWorking(false);
    }
  }
  return (
    <button type="button" className={className} onClick={go} disabled={working} aria-busy={working}>
      <ImageDown size={18} aria-hidden="true" />{working ? busy : label}
    </button>
  );
}
