import { ImageResponse } from "next/og";

export const alt = "PremSetu: matrimony for every Indian family";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The picture shown when someone shares a PremSetu link on WhatsApp and elsewhere.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center",
          padding: "80px", background: "#fbf8f6", color: "#1f1a1c", fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>
          <span style={{ color: "#b0164f" }}>Prem</span>
          <span style={{ color: "#c2410c" }}>Setu</span>
        </div>
        <div style={{ fontSize: 76, fontWeight: 700, marginTop: 28, lineHeight: 1.1, maxWidth: 950 }}>
          Find a life partner your family will trust.
        </div>
        <div style={{ fontSize: 34, color: "#5e5458", marginTop: 32 }}>
          Every profile checked · Numbers private until both agree · ₹499 once
        </div>
      </div>
    ),
    size,
  );
}
