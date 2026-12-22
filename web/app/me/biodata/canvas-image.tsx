"use client";

import { PictureButton } from "../picture-button";
import { AMBER, BLUSH, GOLD, INK, LINE, MUTED, PAD, ROSE, W, diamond, load, paintSheet, sheetFoot, sheetTitle, startPaper, toPng, wrap } from "../paper";

/** What the picture shows: the same facts as the biodata page, already in the reader's language. */
export type BioPicture = {
  name: string; sub: string; phone: string | null; id: string; about: string | null;
  prompt: { q: string; a: string } | null; groups: { title: string; rows: [string, string][] }[];
  photo: string | null; initials: string; tone: readonly [string, string]; qr: string;
  brand: string; biodata: string; scan: string; footer: string;
};

const PW = 260, PH = 330; // the arched photo

async function draw(d: BioPicture): Promise<Blob | null> {
  const p = await startPaper(`${d.name}${d.about ?? ""}${d.prompt?.a ?? ""}${d.biodata}`);
  const { ctx, f } = p;
  const inner = W - PAD * 2, gap = 44, colW = (inner - gap) / 2, labelW = 178;

  // First pass: measure, so the sheet is exactly as tall as its content.
  ctx.font = p.d(31);
  const about = d.about ? wrap(ctx, d.about, inner, 6) : [];
  ctx.font = p.d(29);
  const answer = d.prompt ? wrap(ctx, d.prompt.a, inner - 60, 4) : [];
  // A long label ("Mother tongue") can take two lines while its value takes one.
  const rowH = ([label, v]: [string, string]) => {
    ctx.font = f(24); const a = wrap(ctx, label, labelW - 12, 2).length * 30 + 22;
    ctx.font = f(25, true); return Math.max(a, wrap(ctx, v, colW - labelW).length * 34 + 20);
  };
  const groupsH = d.groups.reduce((h, g) => {
    let gh = 48;
    for (let i = 0; i < g.rows.length; i += 2) gh += Math.max(rowH(g.rows[i]!), g.rows[i + 1] ? rowH(g.rows[i + 1]!) : 0);
    return h + gh + 30;
  }, 0);
  const top = 232;
  const H = Math.max(1350, Math.ceil(top + PH + 46 + (about.length ? about.length * 46 + 34 : 0) + groupsH
    + (d.prompt ? 64 + answer.length * 42 + 60 : 0) + 210));
  await paintSheet(p, H);
  sheetTitle(p, d.biodata, 158);

  // The photo in an arch with a gold line around it (or the initials on their own colour).
  const [photo, qr] = await Promise.all([d.photo ? load(d.photo) : null, load(d.qr)]);
  let y = top;
  const arch = (o: number) => { ctx.beginPath(); ctx.roundRect(PAD - o, y - o, PW + o * 2, PH + o * 2, [PW / 2 + o, PW / 2 + o, 22 + o, 22 + o]); };
  ctx.save(); arch(0); ctx.clip();
  if (photo) {
    const s = Math.max(PW / photo.width, PH / photo.height);
    // Faces sit in the upper part of a portrait, so a tall photo loses more from the bottom than the top.
    ctx.drawImage(photo, PAD + (PW - photo.width * s) / 2, y + (PH - photo.height * s) * 0.3, photo.width * s, photo.height * s);
  } else {
    ctx.fillStyle = d.tone[0]; ctx.fillRect(PAD, y, PW, PH);
    ctx.fillStyle = d.tone[1]; ctx.font = p.d(104); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(d.initials, PAD + PW / 2, y + PH / 2 + 10); ctx.textAlign = "left"; ctx.textBaseline = "top";
  }
  ctx.restore();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; arch(8); ctx.stroke();

  // Name, age and place, phone if switched on, ID.
  const tx = PAD + PW + 52, tw = W - PAD - tx;
  let size = 68;
  ctx.font = p.d(size);
  while (size > 46 && wrap(ctx, d.name, tw).length > 2) { size -= 4; ctx.font = p.d(size); }
  const nameLines = wrap(ctx, d.name, tw, 2), step = size * 1.14;
  ctx.font = f(31);
  const subLines = wrap(ctx, d.sub, tw, 2);
  let ty = y + Math.max(24, (PH - nameLines.length * step - subLines.length * 42 - (d.phone ? 50 : 0) - 54) / 2 + 16);
  ctx.fillStyle = INK; ctx.font = p.d(size);
  for (const l of nameLines) { ctx.fillText(l, tx, ty); ty += step; }
  ty += 12;
  ctx.fillStyle = MUTED; ctx.font = f(31);
  for (const l of subLines) { ctx.fillText(l, tx, ty); ty += 42; }
  if (d.phone) { ctx.fillStyle = INK; ctx.font = f(31, true); ctx.fillText(d.phone, tx, ty + 6); ty += 50; }
  ctx.fillStyle = AMBER; ctx.font = f(24, true); ctx.fillText(d.id, tx, ty + 10);
  y += PH + 46;

  if (about.length) {
    ctx.fillStyle = INK; ctx.font = p.d(31);
    for (const l of about) { ctx.fillText(l, PAD, y); y += 46; }
    y += 34;
  }

  // Fact groups, two columns of label and value.
  for (const g of d.groups) {
    diamond(ctx, PAD + 7, y + 17);
    ctx.fillStyle = AMBER; ctx.font = p.d(28); ctx.fillText(g.title, PAD + 28, y);
    const gw = ctx.measureText(g.title).width;
    ctx.fillStyle = LINE; ctx.fillRect(PAD + 48 + gw, y + 18, inner - 48 - gw, 2);
    y += 48;
    for (let i = 0; i < g.rows.length; i += 2) {
      const h = Math.max(rowH(g.rows[i]!), g.rows[i + 1] ? rowH(g.rows[i + 1]!) : 0);
      for (const [j, x] of [[0, PAD], [1, PAD + colW + gap]] as const) {
        const row = g.rows[i + j];
        if (!row) continue;
        ctx.fillStyle = MUTED; ctx.font = f(24);
        wrap(ctx, row[0], labelW - 12, 2).forEach((l, k) => ctx.fillText(l, x, y + 9 + k * 30));
        ctx.fillStyle = INK; ctx.font = f(25, true);
        wrap(ctx, row[1], colW - labelW).forEach((l, k) => ctx.fillText(l, x + labelW, y + 8 + k * 34));
        ctx.fillStyle = LINE; ctx.fillRect(x, y + h - 2, colW, 1);
      }
      y += h;
    }
    y += 30;
  }

  if (d.prompt) {
    const boxH = 64 + answer.length * 42 + 22;
    ctx.fillStyle = BLUSH; ctx.beginPath(); ctx.roundRect(PAD, y, inner, boxH, 24); ctx.fill();
    ctx.fillStyle = ROSE; ctx.font = f(23, true); ctx.fillText(d.prompt.q, PAD + 30, y + 22);
    ctx.fillStyle = INK; ctx.font = p.d(29);
    answer.forEach((l, k) => ctx.fillText(l, PAD + 30, y + 60 + k * 42));
  }

  // Foot: the code that opens the profile on the left, the name on the right.
  ctx.fillStyle = GOLD; ctx.fillRect(PAD, H - 194, inner, 1.5);
  if (qr) ctx.drawImage(qr, PAD, H - 172, 112, 112);
  ctx.fillStyle = MUTED; ctx.font = f(22);
  wrap(ctx, d.scan, 250, 2).forEach((l, k) => ctx.fillText(l, PAD + 130, H - 142 + k * 30));
  await sheetFoot(p, H, d.brand, d.footer);
  return toPng(p.c);
}

export function BiodataPictureButton({ data, ...rest }: { data: BioPicture; file: string; label: string; busy: string; failed: string }) {
  return <PictureButton draw={() => draw(data)} {...rest} />;
}
