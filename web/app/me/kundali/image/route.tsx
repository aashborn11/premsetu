/* eslint-disable @next/next/no-img-element -- next/og draws plain <img>, not next/image */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { ImageResponse } from "next/og";
import { currentViewer } from "@/lib/session";
import { takeRate } from "@/lib/rate";
import { getMyProfile } from "@/lib/data";
import { birthUtc, kundaliFor, myBirth } from "@/lib/astro/store";
import { runningDasha } from "@/lib/astro/dasha";
import { cityById } from "@/lib/astro/cities";
import { BODIES, signOf } from "@/lib/astro/ephem";
import { bodyName, bodyShort, nakshatraName, signName } from "@/lib/astro/names";
import { brandArt } from "@/app/brand-mark";
import { BUSINESS } from "@/lib/business";
import { housePlaces } from "@/lib/astro/houses";

export const dynamic = "force-dynamic";

const W = 1080, H = 1350;
const font = (f: string) => readFile(join(process.cwd(), "public", "fonts", f));
// English only: the picture renderer can't join Devanagari letters correctly (same as the biodata picture).
const LATIN = /^[\u0000-\u024f\u2000-\u206f\s]*$/;

/**
 * Your own kundali as one picture, to send to family or a pandit on WhatsApp.
 * Signed-in, registered, and only your own: birth time and place never appear on anyone else's screen.
 */
export async function GET() {
  const v = await currentViewer();
  if (!v) return new NextResponse(null, { status: 401 });
  if (!v.hasProfile || !v.isRegistered) return new NextResponse(null, { status: 403 });
  if (!(await takeRate("imageDraw", v.id))) return new NextResponse(null, { status: 429, headers: { "retry-after": "600" } });
  const [birth, p] = await Promise.all([myBirth(v.id), getMyProfile(v.id)]);
  const k = birth?.place ? kundaliFor(birth.dob, birth) : null;
  if (!birth || !k || !p) return new NextResponse(null, { status: 404 });

  const [l4, l7, { emblem }] = await Promise.all([
    font("noto-sans-latin-400-normal.woff"), font("noto-sans-latin-700-normal.woff"), brandArt(),
  ]);
  const ink = "#2e1e1a", muted = "#6b564c", rose = "#8e2a3b", gold = "#c8922e", line = "#f0e2d2";
  const city = cityById(birth.place);
  const date = new Date(`${birth.dob}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const time = birth.time
    ? new Date(`2000-01-01T${birth.time}:00Z`).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })
    : "Time not known";
  const name = p.full_name && LATIN.test(p.full_name) ? p.full_name : "";
  const dasha = runningDasha(birthUtc(birth.dob, birth.time), k.chart.lon.moon, new Date());
  const manglik = k.manglikLagna === null || k.manglikLagna === k.manglikMoon ? (k.manglikMoon ? "Yes" : "No") : "Mild";
  const facts: [string, string][] = [
    ["Moon sign (Rashi)", signName(k.moonSign, "en")],
    ["Nakshatra", `${nakshatraName(k.nakshatra, "en")}, pada ${k.pada}`],
    ...(k.lagna !== null ? [["Lagna", signName(k.lagna, "en")] as [string, string]] : []),
    ["Sun sign", signName(k.sunSign, "en")],
    ["Mangal dosha", manglik],
    ...(dasha ? [["Running dasha", `${bodyName(dasha.maha.lord, "en")} / ${bodyName(dasha.antar.lord, "en")}`] as [string, string]] : []),
  ];

  // The North Indian chart, drawn with boxes and rotated lines (the renderer has no SVG paths with text).
  const C = 680, first = signOf(k.chart.asc ?? k.chart.lon.moon);
  const inHouse: string[][] = Array.from({ length: 12 }, () => []);
  for (const b of BODIES) inHouse[(signOf(k.chart.lon[b]) - first + 12) % 12]!.push(bodyShort(b, "en"));
  if (k.chart.asc !== null) inHouse[0]!.unshift("Asc");
  const SPOT: [number, number][] = [
    [150, 80], [75, 36], [36, 75], [80, 150], [36, 225], [75, 266], [150, 222], [225, 266], [264, 225], [222, 150], [264, 75], [225, 36],
  ];
  const s = C / 300;
  // A straight line of length len, centred on (cx, cy), turned by deg.
  const lineAt = (cx: number, cy: number, len: number, deg: number) => ({
    position: "absolute" as const, left: cx - len / 2, top: cy - 1.5, width: len, height: 3, background: gold, transform: `rotate(${deg}deg)`,
  });
  // A little longer than exact, so the lines always meet at the corners (the frame covers the ends).
  const diag = C * Math.SQRT2 + 40, side = C / Math.SQRT2 + 40;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", background: "#fff9f1",
        color: ink, fontFamily: "Noto Sans", padding: "52px 64px", fontSize: 28 }}>
        <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src={emblem} width={56} height={48} alt="" style={{ width: 56, height: 48 }} />
            <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: "#5a2236" }}>Prem Setu</div>
          </div>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: rose, letterSpacing: 4 }}>KUNDALI</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 28 }}>
          {name && <div style={{ display: "flex", fontSize: 52, fontWeight: 700 }}>{name}</div>}
          <div style={{ display: "flex", fontSize: 28, color: muted, marginTop: 8 }}>
            {[date, time, city?.name].filter(Boolean).join(" · ")}
          </div>
        </div>

        <div style={{ display: "flex", position: "relative", width: C, height: C, flexShrink: 0, marginTop: 28, background: "#fffaf0", overflow: "hidden" }}>
          <div style={lineAt(C / 2, C / 2, diag, 45)} />
          <div style={lineAt(C / 2, C / 2, diag, -45)} />
          <div style={lineAt(C / 4, C / 4, side, -45)} />
          <div style={lineAt((3 * C) / 4, C / 4, side, 45)} />
          <div style={lineAt(C / 4, (3 * C) / 4, side, 45)} />
          <div style={lineAt((3 * C) / 4, (3 * C) / 4, side, -45)} />
          <div style={{ position: "absolute", left: 0, top: 0, width: C, height: C, border: `4px solid ${gold}`, display: "flex" }} />
          {SPOT.flatMap(([x, y], h) => {
            // Same places as the page's chart (lib/astro/houses.ts gives text baselines in a 300 box).
            const items = inHouse[h]!;
            const place = housePlaces(h, items.length, x, y);
            const at = ([px, py]: [number, number], size: number) => ({ position: "absolute" as const, left: px * s - 60, top: py * s - size * 0.95, width: 120,
              display: "flex", justifyContent: "center", fontSize: size });
            return [
              <div key={`${h}n`} style={{ ...at(place.label, 22), color: muted }}>{String(((first + h) % 12) + 1)}</div>,
              ...items.map((it, i) => (
                <div key={`${h}${it}`} style={{ ...at(place.items[i]!, 28), fontWeight: 700, color: it === "Asc" ? rose : ink }}>{it}</div>
              )),
            ];
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", width: "100%", columnGap: 40, marginTop: 30 }}>
          {facts.map(([label, value]) => (
            <div key={label} style={{ display: "flex", width: 456, padding: "9px 0", borderBottom: `1px solid ${line}` }}>
              <div style={{ display: "flex", width: 220, flexShrink: 0, color: muted, fontSize: 24 }}>{label}</div>
              <div style={{ display: "flex", flexGrow: 1, fontWeight: 700, fontSize: 24 }}>{value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", width: "100%", marginTop: "auto", paddingTop: 18, fontSize: 21, color: muted }}>
          {`Lahiri ayanamsa · For guidance only · ${BUSINESS.site}`}
        </div>
      </div>
    ),
    {
      width: W, height: H,
      fonts: [
        { name: "Noto Sans", data: l4, weight: 400, style: "normal" },
        { name: "Noto Sans", data: l7, weight: 700, style: "normal" },
      ],
      headers: { "cache-control": "private, no-store", "x-robots-tag": "noindex", "cross-origin-resource-policy": "same-origin" },
    },
  );
}
