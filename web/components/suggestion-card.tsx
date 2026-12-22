import { ViewTransition } from "react";
import Link from "next/link";
import { BadgeCheck, CameraOff, Heart, HeartHandshake, Inbox, Lock, MapPin, Phone, Send } from "lucide-react";
import { answerInterestAction } from "@/app/actions";
import { SubmitButton } from "./submit-button";
import type { Card } from "@/lib/data";
import { getLang, getT } from "@/lib/i18n";
import { heightText, relLabel, type Key } from "@/lib/i18n-dict";
import { placeText, workText } from "@/lib/words";
import { Portrait } from "./portrait";
import { HeartButton } from "./heart-button";

// A person, photo first (the way people look at matrimony profiles, and at every modern
// people app). The photo only loads when the database says this viewer may see it (members;
// or only matches, if the person chose that), through /api/photo, which asks the database
// again. Otherwise the card shows a quiet placeholder with initials and says who can see the photo,
// and never links to it. Every card on the site is an approved profile, hence the check.
export async function SuggestionCard({ card, isMember, extra = false, priority = false, saved, morph = true, after, guna }: {
  card: Card;
  /** Guna Milan total with the viewer (members with birth details only). */
  guna?: number;
  /** Extra line at the foot of the card (e.g. your private note tags on the shortlist). */
  after?: React.ReactNode;
  /** Shortlist state; leave out where the viewer cannot save (signed out, or no profile). */
  saved?: boolean;
  isMember: boolean;
  /** Also show education (lists where there is room). */
  extra?: boolean;
  priority?: boolean;
  /** Photo morphs into the profile photo on open. Off where the same person shows twice (own-profile preview). */
  morph?: boolean;
}) {
  const t = await getT();
  const lang = await getLang();
  const place = placeText(card.city, card.state, lang);
  const facts = [
    relLabel(t, card.religion),
    workText(lang, card.profession),
    isMember && extra ? card.education : null, // (cut to one line on phones below)
    isMember ? heightText(t, card.height_cm, false) : null,
  ]
    .filter(Boolean)
    // No-break space before the dot: a wrapped line never starts with "·".
    .join("\u00a0· ");
  const days = card.active_days;
  const active = days == null ? null : days === 0 ? t("act.today") : days <= 7 ? t("act.week") : t("act.twoWeeks");

  return (
    <li data-pid={card.id} className="card card-hover group relative overflow-hidden grid content-start">
      {/* Same name as the photo on the profile page: the photo grows into place when the profile opens. */}
      <ViewTransition name={morph ? `ph-${card.id}` : undefined} share="morph" default="none">
      {/* Non-members can't see any photo, so a full 4:5 frame per card would be a wall of placeholders: square on phones, wider on desktop. */}
      <div className={`relative ${isMember ? "aspect-[4/5]" : "aspect-square md:aspect-[6/5]"} bg-sunken overflow-hidden`}>
        {isMember && card.photo_shown ? (
          <>
          {/* The initials tone sits under the photo, so a slow photo shows a calm placeholder, not a grey box. */}
          <Portrait id={card.id} name={card.name} className="absolute inset-0" />
          {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser */}
          <img
            src={`/api/photo/${card.id}`}
            alt={t("sc.photoOf", { name: card.name })}
            loading={priority ? "eager" : "lazy"}
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          </>
        ) : (
          <Portrait id={card.id} name={card.name} className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
        {active && (
          <span className="badge badge-glass absolute top-2.5 left-2.5 text-xs sm:text-[0.8rem]">
            <span aria-hidden="true" className={`size-2 rounded-full ${days! <= 7 ? "bg-ok" : "bg-line-strong"}`} />
            {active}
          </span>
        )}
        {guna !== undefined && (
          <span className="badge badge-glass absolute bottom-2.5 left-2.5 text-xs sm:text-[0.8rem] font-bold">
            <span aria-hidden="true" className="text-saffron-ink">✦</span>{t("sc.guna", { n: guna % 1 ? guna.toFixed(1) : guna })}
          </span>
        )}
        {saved !== undefined && (
          <HeartButton id={card.id} saved={saved} saveLabel={t("sc.save", { name: card.name })} unsaveLabel={t("sc.unsave", { name: card.name })}
            toasts={{ saved: t("toast.saved"), removed: t("toast.removed"), view: t("toast.view") }} />
        )}
        {/* No photo: a small quiet marker (a row of initials cards each saying "No photo yet" read as noise).
            A locked photo keeps the full pill: it tells people what membership or a match unlocks. */}
        {!card.has_photo ? (
          <span className="badge-glass absolute bottom-2.5 right-2.5 grid place-items-center size-7 rounded-full text-muted" title={t("sc.noPhoto")}>
            <CameraOff size={14} aria-hidden="true" />
            <span className="sr-only">{t("sc.noPhoto")}</span>
          </span>
        ) : !(isMember && card.photo_shown) && (
          <span className="badge badge-glass absolute bottom-2 left-1.5 right-1.5 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 justify-center text-muted whitespace-nowrap text-xs sm:text-[0.8rem] max-sm:px-1.5 max-sm:gap-1">
            <Lock size={12} aria-hidden="true" className="shrink-0" />{card.photo_for_matches ? t("sc.photoMatches") : t("sc.photoMembers")}
          </span>
        )}
      </div>
      </ViewTransition>
      <div className="grid gap-1 p-3 sm:p-4 min-w-0">
        <h3 className="font-bold text-[0.98rem] sm:text-[1.05rem] leading-tight">
          {/* First name only, like Hinge and Bumble: full names are on the profile, and lists stay readable. The name may shorten; the age and tick never do. All inline (not flex), so "Name, 29" stays one
              phrase for screen readers and copy; the block link gives the name's max-width a real size. */}
          <Link href={`/p/${card.id}`} className="block text-ink no-underline after:absolute after:inset-0 after:rounded-[20px] whitespace-nowrap overflow-hidden">
            <span className="inline-block max-w-[calc(100%-4.1em)] truncate align-bottom">{card.name.trim().split(/\s+/)[0] || card.name}</span>, {card.age}
            <BadgeCheck size={17} className="inline-block text-rose ml-1.5 align-[-3px]" aria-label={t("sc.checked")} role="img" />
          </Link>
        </h3>
        {place && (
          <p className="text-sm text-muted flex items-center gap-1 min-w-0">
            <MapPin size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{place}</span>
          </p>
        )}
        {facts && <p className="text-sm text-ink/80 line-clamp-2">{facts}</p>}
        {card.rel === "received" && card.rcv_id ? (
          // They already said yes to you: answer right here. Accepting opens their profile with the number;
          // saying no takes a moment longer on the profile, on purpose.
          <form action={answerInterestAction} className="relative z-10 mt-1 grid gap-1.5">
            <p className="flex items-center gap-1.5 text-[0.8rem] font-bold text-rose-ink"><Inbox size={14} aria-hidden="true" />{t("sc.relReceived")}</p>
            <input type="hidden" name="id" value={card.rcv_id} />
            <SubmitButton name="answer" value="accept" className="btn btn-primary btn-sm w-full" pending={t("common.sending")}
              label={t("sc.acceptFrom", { name: card.name.trim().split(/\s+/)[0] || card.name })}>
              <Heart size={15} aria-hidden="true" />{t("common.accept")}
            </SubmitButton>
          </form>
        ) : card.rel === "matched" ? (
          // A match is the one card where the next step is talking: one tap to their number.
          <div className="relative z-10 mt-1 grid gap-1.5">
            <p className="flex items-center gap-1.5 text-[0.8rem] font-bold text-ok"><HeartHandshake size={14} aria-hidden="true" />{t("sc.relMatched")}</p>
            <Link href={`/p/${card.id}#act`} className="btn btn-secondary btn-sm w-full"
              aria-label={t("sc.talkTo", { name: card.name.trim().split(/\s+/)[0] || card.name })}>
              <Phone size={15} aria-hidden="true" />{t("sc.talk")}
            </Link>
          </div>
        ) : card.rel && (
          <p className="mt-0.5 flex items-center gap-1.5 text-[0.8rem] font-bold text-rose-ink">
            {card.rel === "sent" ? <Send size={13} aria-hidden="true" /> : <Inbox size={14} aria-hidden="true" />}
            {card.rel === "sent" ? t("sc.relSent") : t("sc.relReceived")}
          </p>
        )}
        {isMember && card.quote && (
          <p className="mt-1.5 rounded-xl bg-blush px-2.5 py-2 text-[0.85rem] leading-snug font-display italic [overflow-wrap:anywhere]">
            <span className="sr-only">{t(`pq.${card.quote.q}` as Key)} </span>
            <span className="line-clamp-2">“{card.quote.a}”</span>
          </p>
        )}
      </div>
      {after}
    </li>
  );
}
