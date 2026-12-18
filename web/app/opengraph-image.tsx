import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { MarkSvg } from "@/app/brand-mark";

export const alt = "PremSetu: matrimony for every Indian family";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The illustrated people from the home page hero (fictional; drawn by scripts/demo-portraits.mjs).
const ART = ["sana", "aditi", "karan"] as const;

// The picture shown when someone shares a PremSetu link on WhatsApp and elsewhere. No real people in it.
export default async function OpengraphImage() {
  const art = await Promise.all(ART.map(async (n) =>
    `data:image/png;base64,${(await readFile(join(process.cwd(), "public", "art", "og", `${n}.png`))).toString("base64")}`));
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", alignItems: "center", padding: "0 72px",
        background: "#fcf8f6", color: "#2a1020", fontFamily: "sans-serif",
      }}>
        <div style={{ display: "flex", flexDirection: "column", width: 590, flexShrink: 0, marginRight: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <MarkSvg size={64} />
            <div style={{ display: "flex", fontSize: 46, fontWeight: 700 }}>
              <div style={{ display: "flex", color: "#b0164f" }}>Prem</div>
              <div style={{ display: "flex", color: "#b34f00", marginLeft: -6 }}>Setu</div>
            </div>
          </div>
          <div style={{ fontSize: 70, fontWeight: 700, marginTop: 30, lineHeight: 1.08, letterSpacing: -1.5 }}>
            Find a life partner your family will trust.
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 34 }}>
            {["Every profile checked", "Numbers private", "₹499 once"].map((x) => (
              <div key={x} style={{ display: "flex", alignItems: "center", height: 52, flexShrink: 0, whiteSpace: "nowrap", fontSize: 22, fontWeight: 600, padding: "0 18px", borderRadius: 999,
                background: "#ffffff", border: "1px solid #ecd9df", color: "#7a1240" }}>{x}</div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 400 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14, padding: "0 6px" }}>
            {art.map((src, i) => (
              <div key={i} style={{
                display: "flex", width: 120, height: i === 1 ? 232 : 192, overflow: "hidden",
                borderTopLeftRadius: 64, borderTopRightRadius: 64, border: "6px solid #ffffff", borderBottom: "none",
                boxShadow: "0 18px 36px rgba(42,16,32,0.16)",
              }}>
                <img src={src} width={128} height={160} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "center", height: 64, alignItems: "center", borderRadius: 16,
            background: "#ead9c4", color: "#5a3a22", fontSize: 24, fontWeight: 600 }}>Every family. Every community.</div>
        </div>
      </div>
    ),
    size,
  );
}
