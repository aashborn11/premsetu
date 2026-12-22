import { ImageResponse } from "next/og";
import { ShareName, shareKit, SHARE_SIZE } from "@/app/share-art";
import { viewProfile } from "@/lib/data";
import { placeText } from "@/lib/fields";
import { initialsOf, tone } from "@/components/portrait";

export const alt = "A profile on PremSetu";
export const size = SHARE_SIZE;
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
  const { back, emblem, options } = await shareKit();
  const name = card ? card.name.trim().split(/\s+/)[0] || card.name : null;
  const place = card ? placeText(card.city, card.state) : "";
  const facts = card ? [card.religion, card.profession].filter(Boolean).join(" · ") : "";

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", fontFamily: "Text", color: "#2e1e1a" }}>
        {back}
        <div style={{ display: "flex", alignItems: "center", gap: 64, position: "absolute", top: 96, left: 80, width: 1040, height: 514 }}>
          {/* the arched window every picture on the site sits in */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 330, height: 420, flexShrink: 0,
            borderRadius: "165px 165px 22px 22px", background: a, border: "9px solid #ffffff", boxShadow: "0 0 0 3px #e2a63d, 0 22px 44px rgba(94,26,39,0.18)",
            color: b, fontFamily: "Heading", fontSize: 140 }}>
            {name ? initialsOf(card!.name) : <img src={emblem} width={190} height={163} alt="" style={{ width: 190, height: 163 }} />}
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: 640 }}>
            <ShareName emblem={emblem} />
            <div style={{ display: "flex", fontFamily: "Heading", fontSize: name && name.length > 11 ? 62 : 84, lineHeight: 1.05, marginTop: 28, letterSpacing: -1.5 }}>
              {name ? `${name}, ${card!.age}` : "A profile on PremSetu"}
            </div>
            {place && <div style={{ display: "flex", fontSize: 36, marginTop: 14, color: "#6b5148" }}>{place}</div>}
            {facts && <div style={{ display: "flex", fontSize: 32, marginTop: 6, color: "#6b5148" }}>{facts}</div>}
            <div style={{ display: "flex", marginTop: 30 }}>
              <div style={{ display: "flex", alignItems: "center", height: 54, padding: "0 24px", borderRadius: 999, fontSize: 24, fontWeight: 700,
                background: "#ffffff", border: "2px solid #efcfc9", color: "#5e1a27" }}>{name ? "Checked by the PremSetu team" : "Every profile is checked by a person"}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    options,
  );
}
