/* eslint-disable @next/next/no-img-element -- next/og draws plain <img>, not next/image */
import QRCode from "qrcode";
import { siteUrl } from "@/lib/env";
import { refText } from "@/lib/ref";
import { bioAstro } from "../astro";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { ImageResponse } from "next/og";
import { getUser } from "@/lib/auth";
import { takeRate } from "@/lib/rate";
import { getMyProfile } from "@/lib/data";
import { readPhoto } from "@/lib/photos";
import { phoneLabel, placeText } from "@/lib/fields";
import { translator, type Key } from "@/lib/i18n-dict";
import { brandArt } from "@/app/brand-mark";
import { BUSINESS } from "@/lib/business";
import { initialsOf, tone } from "@/components/portrait";
import { bioGroups } from "../groups";

export const dynamic = "force-dynamic";

const W = 1080;
const font = (f: string) => readFile(join(process.cwd(), "public", "fonts", f));
// The picture is in English: the image renderer can't join Devanagari letters correctly, and a broken
// Hindi biodata is worse than an English one. The font has no rupee sign, so amounts say "Rs".
const LATIN = /^[\u0000-\u024f\u2000-\u206f\u20b9\u2122\s]*$/;
const rs = (s: string) => s.replace(/₹\s?/g, "Rs ");

/** Your own biodata as one picture (portrait, sized for WhatsApp). Signed-in only, and only your own profile.
    Your phone number is on it only with ?phone=1, the same switch as on the page. */
export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return new NextResponse(null, { status: 401 });
  if (!(await takeRate("imageDraw", user.id))) return new NextResponse(null, { status: 429, headers: { "retry-after": "600" } });
  const p = await getMyProfile(user.id);
  if (!p) return new NextResponse(null, { status: 404 });
  const t = translator("en");
  const withPhone = new URL(req.url).searchParams.get("phone") === "1" && !!p.phone;

  const [l4, l7, { emblem }] = await Promise.all([
    font("noto-sans-latin-400-normal.woff"), font("noto-sans-latin-700-normal.woff"), brandArt(),
  ]);

  // The photo goes on only as JPEG or PNG (the renderer reads no WebP); otherwise the initials tile, as on the site.
  let photo: string | null = null;
  if (p.photo_path && /\.(jpg|png)$/.test(p.photo_path)) {
    const ph = await readPhoto(p.photo_path).catch(() => null);
    if (ph && "bytes" in ph) photo = `data:${ph.type};base64,${ph.bytes.toString("base64")}`;
    else if (ph && "url" in ph) photo = ph.url;
  }

  const latin = (s: string | null | undefined) => (s && LATIN.test(s) ? s : null);
  const groups = bioGroups(t, p, await bioAstro(user.id, "en")).map((g) => ({ ...g, rows: g.rows.filter(([, v]) => LATIN.test(v)) })).filter((g) => g.rows.length);
  const about = latin(p.about);
  const aboutText = about && about.length > 220 ? `${about.slice(0, 217).trimEnd()}…` : about;
  const prompt = (p.prompts ?? []).find((x) => latin(x.a));
  const [bg, fg] = tone(p.id);
  const place = placeText(p.city, p.state);
  const qr = await QRCode.toDataURL(`${siteUrl().replace(/\/$/, "")}/p/${p.id}`, { margin: 1, width: 240, errorCorrectionLevel: "M" });
  const ink = "#2e1e1a", muted = "#6b564c", rose = "#8e2a3b", line = "#f0e2d2";

  // Tall enough for everything: a full profile with the kundali and a prompt runs past 1350 px
  // (the usual 4:5 picture), which used to cut the prompt and the footer off.
  const est = 112 + 48 + 336 + (aboutText ? 30 + Math.ceil(aboutText.length / 62) * 41 : 0) + 30
    + groups.reduce((h, g) => h + 34 + Math.ceil(g.rows.length / 2) * 50 + 26, 0)
    + (prompt ? 30 + 40 + 32 + Math.min(4, Math.ceil(Math.min(prompt.a.length, 160) / 52)) * 37 + 40 : 0) + 60;
  const H = Math.max(1350, Math.min(1920, Math.ceil(est / 10) * 10));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#fff9f1",
        color: ink, fontFamily: "Noto Sans", padding: "56px 64px", fontSize: 28 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src={emblem} width={56} height={48} alt="" style={{ width: 56, height: 48 }} />
            <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: "#5a2236" }}>Prem Setu</div>
          </div>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: rose, letterSpacing: 4 }}>BIODATA</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 40, marginTop: 40, paddingBottom: 36, borderBottom: `2px solid ${line}` }}>
          {photo
            ? <img src={photo} width={220} height={260} alt="" style={{ width: 220, height: 260, borderRadius: 28, objectFit: "cover" }} />
            : <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 220, height: 260, borderRadius: 28,
                background: bg, color: fg, fontSize: 96, fontWeight: 700 }}>{initialsOf(p.full_name)}</div>}
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, minWidth: 0 }}>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>{latin(p.full_name) ?? initialsOf(p.full_name)}</div>
            <div style={{ display: "flex", fontSize: 32, color: muted, marginTop: 12 }}>{[`${p.age}`, latin(place)].filter(Boolean).join(" · ")}</div>
            {withPhone && <div style={{ display: "flex", fontSize: 32, fontWeight: 700, marginTop: 12 }}>{phoneLabel(p.phone)}</div>}
            <div style={{ display: "flex", fontSize: 26, color: muted, marginTop: 12 }}>{`PremSetu ID ${refText(p.ref)}`}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, gap: 6 }}>
            <img src={qr} width={150} height={150} alt="" style={{ width: 150, height: 150, borderRadius: 12 }} />
            <div style={{ display: "flex", fontSize: 18, color: muted }}>Scan to see profile</div>
          </div>
        </div>

        {aboutText && <div style={{ display: "flex", flexShrink: 0, width: W - 128, fontSize: 28, lineHeight: 1.45, marginTop: 30 }}>{aboutText}</div>}

        <div style={{ display: "flex", flexShrink: 0, flexDirection: "column", gap: 26, marginTop: 30 }}>
          {groups.map((g) => (
            <div key={g.title} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: rose, marginBottom: 8 }}>{g.title}</div>
              <div style={{ display: "flex", flexWrap: "wrap", columnGap: 40 }}>
                {g.rows.map(([k, v]) => (
                  <div key={k} style={{ display: "flex", width: 456, padding: "9px 0", borderBottom: `1px solid ${line}` }}>
                    <div style={{ display: "flex", width: 190, flexShrink: 0, color: muted, fontSize: 25 }}>{k}</div>
                    <div style={{ display: "flex", flexGrow: 1, fontWeight: 700, fontSize: 25 }}>{rs(v)}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {prompt && (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 30, padding: "20px 26px", borderRadius: 22, background: "#f3ecfa" }}>
            <div style={{ display: "flex", fontSize: 22, fontWeight: 700, color: rose }}>{t(`pq.${prompt.q}` as Key)}</div>
            <div style={{ display: "flex", width: W - 180, fontSize: 26, marginTop: 6, lineHeight: 1.4 }}>
              {prompt.a.length > 160 ? `${prompt.a.slice(0, 157).trimEnd()}…` : prompt.a}
            </div>
          </div>
        )}

        <div style={{ display: "flex", marginTop: "auto", paddingTop: 24, fontSize: 22, color: muted }}>{`Shared from PremSetu · ${BUSINESS.site}`}</div>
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
