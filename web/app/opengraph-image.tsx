import { ImageResponse } from "next/og";
import { brandArt } from "@/app/brand-mark";

export const alt = "PremSetu Matrimony: रिश्तों का प्रेम सेतु";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The picture shown when someone shares a PremSetu link on WhatsApp and elsewhere: the logo on its white card,
// the tagline in English, three plain promises. No people in it, no prices.
export default async function OpengraphImage() {
  const { logo } = await brandArt();
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 56, padding: "0 64px",
        background: "linear-gradient(135deg, #5e1a27 0%, #3a1b22 100%)", color: "#ffffff", fontFamily: "sans-serif",
      }}>
        <div style={{ display: "flex", width: 470, height: 492, flexShrink: 0, alignItems: "center", justifyContent: "center",
          background: "#ffffff", borderRadius: 32, boxShadow: "0 24px 60px rgba(0,0,0,0.35)" }}>
          <img src={logo} width={420} height={440} alt="" style={{ width: 420, height: 440, objectFit: "contain" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 54, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5 }}>
            <span>Two families.</span>
            <span style={{ color: "#f0c27a" }}>One bridge of love.</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 36 }}>
            {["Every profile checked by a person", "Numbers private until both say yes", "Families meet in person"].map((x) => (
              <div key={x} style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, color: "#f9e6e3" }}>
                <div style={{ display: "flex", width: 14, height: 14, borderRadius: 999, background: "#c9973f" }} />
                {x}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
