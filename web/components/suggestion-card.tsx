import Link from "next/link";
import { Camera, Lock } from "lucide-react";
import type { Card } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { heightText, relLabel } from "@/lib/i18n-dict";
import { ActiveBadge } from "./active-badge";

const TINTS = ["#fbe9ef", "#fdf1dc", "#e6f3ec", "#ece9fb", "#e6f0fb"];
const INKS = ["#7a0f37", "#6b4000", "#14502f", "#3b2f8a", "#16467a"];

// A suggested person, photo first (as people look at matrimony profiles). The photo only
// loads when the database says this viewer may see it (members; or only matches, if the person
// chose that), through /api/photo, which asks the database again. Otherwise the card says a photo
// exists and who can see it (the public card already says so), and never links to it.
export async function SuggestionCard({ card, isMember }: { card: Card; isMember: boolean }) {
  const t = await getT();
  const place = [card.city, card.state].filter(Boolean).join(", ");
  const facts = [relLabel(t, card.religion), card.profession, isMember ? heightText(t, card.height_cm, false) : null]
    .filter(Boolean)
    .join(" · ");
  const n = [...card.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TINTS.length;
  const initials = card.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <li className="card relative overflow-hidden grid content-start hover:border-line-strong transition-colors">
      <div className="relative aspect-[4/5] bg-sunken">
        {isMember && card.photo_shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser
          <img
            src={`/api/photo/${card.id}`}
            alt={t("sc.photoOf", { name: card.name })}
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 grid place-items-center"
            style={{ background: TINTS[n], color: INKS[n] }}
          >
            <span aria-hidden="true" className="font-semibold text-4xl select-none">{initials}</span>
            <span className="absolute bottom-2 inset-x-2 flex items-center justify-center gap-1.5 rounded-full bg-surface/90 px-2 py-1 text-xs font-semibold text-muted">
              {!card.has_photo
                ? <><Camera size={13} aria-hidden="true" />{t("sc.noPhoto")}</>
                : <><Lock size={13} aria-hidden="true" />{card.photo_for_matches ? t("sc.photoMatches") : t("sc.photoMembers")}</>}
            </span>
          </div>
        )}
      </div>
      <div className="grid gap-0.5 p-3 min-w-0">
        <h3 className="font-semibold leading-tight">
          <Link href={`/p/${card.id}`} className="text-ink no-underline hover:underline after:absolute after:inset-0">
            {card.name}, {card.age}
          </Link>
        </h3>
        {place && <p className="text-sm text-muted truncate">{place}</p>}
        {facts && <p className="text-sm line-clamp-2">{facts}</p>}
        <ActiveBadge days={card.active_days} t={t} className="mt-0.5" />
      </div>
    </li>
  );
}
