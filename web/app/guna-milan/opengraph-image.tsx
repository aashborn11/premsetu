import { ImageResponse } from "next/og";
import { brandArt } from "@/app/brand-mark";

export const alt = "Free Guna Milan on PremSetu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Shown when someone shares the free Guna Milan page on WhatsApp: what it is, that it is free and
// private, and a 36-point ring like the one on the page. English only (the picture renderer cannot
// shape Hindi letters correctly).
export default async function GunaOgImage() {
  const { logo } = await brandArt();
  const r = 120, c = 2 * Math.PI * r, part = 28 / 36;
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64, padding: "0 72px",
        background: "linear-gradient(135deg, #5e1a27 0%, #3a1b22 100%)", color: "#ffffff", fontFamily: "sans-serif",
      }}>
        <div style={{ display: "flex", position: "relative", width: 300, height: 300, flexShrink: 0, alignItems: "center", justifyContent: "center" }}>
          <svg width="300" height="300" viewBox="0 0 300 300" style={{ position: "absolute", top: 0, left: 0 }}>
            <circle cx="150" cy="150" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="26" />
            <circle cx="150" cy="150" r={r} fill="none" stroke="#e0a64a" strokeWidth="26" strokeLinecap="round"
              strokeDasharray={`${c * part} ${c}`} transform="rotate(-90 150 150)" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 96, fontWeight: 800, lineHeight: 1 }}>36</div>
            <div style={{ display: "flex", fontSize: 30, color: "#f0c27a", marginTop: 6 }}>gunas</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, color: "#f9e6e3" }}>
            <img src={logo} width={64} height={67} alt="" style={{ width: 64, height: 67, objectFit: "contain", background: "#ffffff", borderRadius: 14, padding: 4 }} />
            PremSetu
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 64, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5, marginTop: 24 }}>
            <span>Guna Milan,</span>
            <span style={{ color: "#f0c27a" }}>free.</span>
          </div>
          <div style={{ display: "flex", width: 640, fontSize: 30, lineHeight: 1.35, color: "#f9e6e3", marginTop: 24 }}>Two dates of birth, one tap. Worked out on your phone.</div>
        </div>
      </div>
    ),
    size,
  );
}
