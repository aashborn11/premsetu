import { ImageResponse } from "next/og";
import { MarkSvg } from "@/app/brand-mark";
import { viewProfile } from "@/lib/data";
import { placeText } from "@/lib/fields";
import { initialsOf, tone } from "@/components/portrait";

export const alt = "A profile on PremSetu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The preview when a profile link is shared on WhatsApp (families do this a lot). Built as a signed-out
// visitor, so it holds only public-card facts anyone could already see on the page: first name, age, place,
// religion, work. Never the photo (private), never the surname. Hidden or unknown profiles get a plain card.
export default async function ProfileOgImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = UUID.test(id) ? await viewProfile(null, id) : null;
  const card = view?.kind === "card" ? view.card : null;
  const [a, b] = tone(id);
  const name = card ? card.name.trim().split(/\s+/)[0] || card.name : null;
  const place = card ? placeText(card.city, card.state) : "";
  const facts = card ? [card.religion, card.profession].filter(Boolean).join(" · ") : "";

  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64, padding: "0 80px",
        background: "radial-gradient(circle at 15% 10%, #fde3ea 0%, #fcf8f6 45%), #fcf8f6", color: "#2a1020", fontFamily: "sans-serif",
      }}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center", width: 330, height: 420, flexShrink: 0, borderRadius: 36,
          background: `radial-gradient(120% 90% at 20% 10%, ${a} 0%, ${b} 100%)`, border: "10px solid #fff",
          boxShadow: "0 24px 48px rgba(42,16,32,0.18)", color: "#fff", fontSize: 140, fontWeight: 700,
        }}>{name ? initialsOf(card!.name) : <MarkSvg size={150} />}</div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <MarkSvg size={52} />
            <div style={{ display: "flex", fontSize: 38, fontWeight: 700 }}>
              <div style={{ display: "flex", color: "#b0164f" }}>Prem</div>
              <div style={{ display: "flex", color: "#b34f00", marginLeft: -5 }}>Setu</div>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 700, marginTop: 26, letterSpacing: -1.5 }}>
            {name ? `${name}, ${card!.age}` : "A profile on PremSetu"}
          </div>
          {place && <div style={{ display: "flex", fontSize: 38, marginTop: 10, color: "#5b4450" }}>{place}</div>}
          {facts && <div style={{ display: "flex", fontSize: 34, marginTop: 6, color: "#5b4450" }}>{facts}</div>}
          <div style={{ display: "flex", marginTop: 34 }}>
            <div style={{ display: "flex", alignItems: "center", height: 54, padding: "0 22px", borderRadius: 999, fontSize: 24, fontWeight: 600,
              background: "#ffffff", border: "1px solid #ecd9df", color: "#7a1240" }}>Checked by the PremSetu team</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
