import { ImageResponse } from "next/og";
import { MarkSvg } from "@/app/brand-mark";

export const alt = "PremSetu: matrimony for every Indian family";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TILES = [
  { i: "A", bg: "linear-gradient(160deg, #c7b8f5, #7b5cd6)", r: -8, x: 0, y: 40 },
  { i: "R", bg: "linear-gradient(160deg, #a6dcc8, #2f8f74)", r: 4, x: 150, y: 0 },
  { i: "S", bg: "linear-gradient(160deg, #f9c6a3, #e5762f)", r: 12, x: 300, y: 50 },
];

// The picture shown when someone shares a PremSetu link on WhatsApp and elsewhere. No real people in it.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", alignItems: "center", padding: "0 72px",
        background: "radial-gradient(circle at 15% 10%, #fde3ea 0%, #fcf8f6 45%), #fcf8f6", color: "#2a1020", fontFamily: "sans-serif",
      }}>
        <div style={{ display: "flex", flexDirection: "column", width: 660, flexShrink: 0 }}>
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
        <div style={{ display: "flex", position: "relative", width: 480, height: 420 }}>
          {TILES.map((t) => (
            <div key={t.i} style={{
              position: "absolute", left: t.x, top: t.y, width: 200, height: 270, borderRadius: 28, background: t.bg,
              transform: `rotate(${t.r}deg)`, display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontSize: 96, fontWeight: 700, border: "8px solid #fff", boxShadow: "0 20px 40px rgba(42,16,32,0.18)",
            }}>{t.i}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
