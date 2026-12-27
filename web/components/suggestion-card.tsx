import { ViewTransition } from "react";
import Link from "next/link";
import { CameraOff, Eye, Heart, HeartHandshake, Inbox, Lock, MapPin, Phone, Send } from "lucide-react";
import { answerInterestAction } from "@/app/actions";
import { AskForm } from "./ask-form";
import { SubmitButton } from "./submit-button";
import type { Card } from "@/lib/data";
import { getLang, getT } from "@/lib/i18n";
import { heightText, optLabel, relLabel, type Key } from "@/lib/i18n-dict";
import { cityText, placeName, placeText, workText } from "@/lib/words";
import { tongueText } from "@/lib/tongues";
import { Portrait } from "./portrait";
import { HeartButton } from "./heart-button";
import { CheckedTick } from "./checks-line";

// A person, photo first (the way people look at matrimony profiles, and at every modern
// people app). The photo only loads when the database says this viewer may see it (members;
// or only matches, if the person chose that), through /api/photo, which asks the database
// again. Visitors and free members can see no photo, so for them a person is a short row led by the name (a wall of
// empty photo frames says nothing about anyone). The tick is only for people the team has fully checked.
export async function SuggestionCard({ card, isMember, priority = false, saved, morph = true, after, corner, ask, guna }: {
  card: Card;
  /** Guna Milan total with the viewer (members with birth details only). */
  guna?: number;
  /** Extra line at the foot of the card (e.g. your private note tags on the shortlist). */
  after?: React.ReactNode;
  /** A small control on the photo's bottom right corner (Browse: "Not now"). */
  corner?: React.ReactNode;
  /** Members: a one-tap "Send interest" on the card while nothing has been said yet. */
  ask?: boolean;
  /** Shortlist state; leave out where the viewer cannot save (signed out, or no profile). */
  saved?: boolean;
  isMember: boolean;
  priority?: boolean;
  /** Photo morphs into the profile photo on open. Off where the same person shows twice (own-profile preview). */
  morph?: boolean;
}) {
  const [t, lang] = [await getT(), await getLang()];
  const first = card.name.trim().split(/\s+/)[0] || card.name;
  // No-break space before the dot: a wrapped line never starts with "·".
  const join = (xs: (string | null | undefined)[]) => xs.filter(Boolean).join("\u00a0· ");
  const faithWork = join([relLabel(t, card.religion), workText(lang, card.profession, card.gender)]);

  // Why this person: the two strongest things you share. Religion is on the card already.
  const why = (card.common ?? []).filter((c) => c.kind !== "religion").slice(0, 2).map((c) =>
    c.kind === "place" ? t("cm.place", { x: placeName(lang, c.value) })
    : c.kind === "tongue" ? t("cm.tongue", { x: tongueText(lang, c.value) ?? c.value })
    : t(c.kind === "diet" ? "cm.diet" : "cm.family", { x: (optLabel(t, c.value) ?? c.value).toLowerCase() }));

  // Where the two of you stand, and the next step if it is yours.
  const standing = card.rel === "received" && card.rcv_id ? (
    // They already said yes to you: answer right here. Accepting opens their profile with the number;
    // saying no takes a moment longer on the profile, on purpose.
    <form action={answerInterestAction} className="relative z-10 mt-1.5 grid gap-1.5">
      <p className="flex items-center gap-1.5 text-[0.8rem] font-bold text-rose-ink"><Inbox size={14} aria-hidden="true" />{t("sc.relReceived")}</p>
      <input type="hidden" name="id" value={card.rcv_id} />
      <SubmitButton name="answer" value="accept" className="btn btn-primary btn-sm w-full" pending={t("common.sending")} label={t("sc.acceptFrom", { name: first })}>
        <Heart size={15} aria-hidden="true" />{t("common.accept")}
      </SubmitButton>
    </form>
  ) : card.rel === "matched" ? (
    // A match is the one card where the next step is talking: one tap to their number.
    <div className="relative z-10 mt-1.5 grid gap-1.5">
      <p className="flex items-center gap-1.5 text-[0.8rem] font-bold text-ok"><HeartHandshake size={14} aria-hidden="true" />{t("sc.relMatched")}</p>
      <Link href={`/p/${card.id}#reach`} className="btn btn-secondary btn-sm btn-wrap w-full max-sm:px-2" aria-label={t("sc.talkTo", { name: first })}>
        <Phone size={15} className="max-[430px]:hidden" aria-hidden="true" />{t("sc.talk")}
      </Link>
    </div>
  ) : card.rel ? (
    <p className="mt-1 flex items-center gap-1.5 text-[0.8rem] font-bold text-rose-ink">
      {card.rel === "sent" ? <Send size={13} aria-hidden="true" /> : <Inbox size={14} aria-hidden="true" />}
      {card.rel === "sent" ? t("sc.relSent") : t("sc.relReceived")}
    </p>
  ) : null;
  const heart = saved !== undefined && (
    <HeartButton id={card.id} saved={saved} saveLabel={t("sc.save", { name: card.name })} unsaveLabel={t("sc.unsave", { name: card.name })}
      toasts={{ saved: t("toast.saved"), removed: t("toast.removed"), view: t("toast.view") }} />
  );

  // Whom you have already opened: a quiet eye after the name, so a long list keeps its place from one evening to the next.
  const seen = card.opened && !card.rel ? (
    <span className="ml-1.5 inline-block align-[-2px] text-muted" title={t("sc.opened")}><Eye size={15} aria-hidden="true" /><span className="sr-only">{t("sc.opened")}</span></span>
  ) : null;

  if (!isMember) {
    return (
      <li data-pid={card.id} className="card card-hover group relative overflow-hidden flex">
        <ViewTransition name={morph ? `ph-${card.id}` : undefined} share="morph" default="none">
          <Portrait id={card.id} name={first} className="relative w-[5.75rem] shrink-0" textSize="text-[2.05rem]" />
        </ViewTransition>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 p-4">
          <h3 className={`font-bold text-lg leading-tight ${heart ? "pr-10" : ""}`}>
            <Link href={`/p/${card.id}`} className="text-ink no-underline after:absolute after:inset-0 after:rounded-[20px] [overflow-wrap:anywhere]">{first}, {card.age}<CheckedTick on={card.checked} size={17} className="inline-block ml-1.5 align-[-3px]" t={t} />{seen}</Link>
          </h3>
          {(card.city || card.state) && <p className={`text-muted ${heart ? "pr-10" : ""}`}>{placeText(card.city, card.state, lang)}</p>}
          {faithWork && <p>{faithWork}</p>}
          {why.length > 0 && <p className="text-sm font-semibold text-ok">{why.join(" · ")}</p>}
          {card.has_photo && <span className="sr-only">{card.photo_for_matches ? t("sc.photoMatches") : t("sc.photoMembers")}</span>}
          {standing}
          {after}
        </div>
        {heart}
        {corner}
      </li>
    );
  }

  const days = card.active_days;
  const gunaText = guna === undefined ? undefined : guna % 1 ? guna.toFixed(1) : `${guna}`;
  const active = days == null ? null : days === 0 ? t("act.today") : days <= 7 ? t("act.week") : t("act.twoWeeks");
  // One line that always fits: the city (the state is on the profile) and the height.
  const place = join([cityText(lang, card.city) ?? placeText(null, card.state, lang), heightText(t, card.height_cm, false)]);
  return (
    <li data-pid={card.id} className="card card-hover group relative overflow-hidden flex flex-col">
      {/* Same name as the photo on the profile page: the photo grows into place when the profile opens. */}
      <ViewTransition name={morph ? `ph-${card.id}` : undefined} share="morph" default="none">
      <div className="relative aspect-[4/5] bg-sunken overflow-hidden">
        {/* The initials tone sits under the photo, so a slow photo shows a calm placeholder, not a grey box. */}
        <Portrait id={card.id} name={card.name} className="absolute inset-0" />
        {card.photo_shown && (
          // eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser
          <img
            src={`/api/photo/${card.id}`}
            alt={t("sc.photoOf", { name: card.name })}
            loading={priority ? "eager" : "lazy"}
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
        {active && (
          <span className="badge badge-glass absolute top-2.5 left-2.5 max-w-[calc(100%-4.25rem)] text-xs sm:text-[0.8rem]">
            <span aria-hidden="true" className={`size-2 rounded-full ${days! <= 7 ? "bg-ok" : "bg-line-strong"}`} />
            <span className="truncate">{active}</span>
          </span>
        )}
        {guna !== undefined && (
          <span className="badge badge-glass absolute bottom-2.5 left-2.5 text-xs sm:text-[0.8rem] font-bold">
            <span aria-hidden="true" className="text-saffron-ink">✦</span>
            {/* Next to the "Not now" button there is only room for the number on a phone. */}
            {corner ? <><span aria-hidden="true" className="sm:hidden">{gunaText}/36</span><span className="max-sm:sr-only">{t("sc.guna", { n: gunaText! })}</span></> : t("sc.guna", { n: gunaText! })}
          </span>
        )}
        {heart}
        {corner}
        {/* No photo: a small quiet marker. A photo kept for matches says so: it tells people what a yes opens. */}
        {!card.has_photo ? !corner && (
          <span className="badge-glass absolute bottom-2.5 right-2.5 grid place-items-center size-7 rounded-full text-muted" title={t("sc.noPhoto")}>
            <CameraOff size={14} aria-hidden="true" />
            <span className="sr-only">{t("sc.noPhoto")}</span>
          </span>
        ) : !card.photo_shown && (
          <span className={`badge badge-glass absolute left-2.5 ${corner ? "right-14" : "right-2.5"} justify-center text-muted whitespace-nowrap text-xs max-sm:px-1.5 max-sm:gap-1 ${guna !== undefined ? "bottom-11" : "bottom-2.5"}`}>
            <Lock size={12} aria-hidden="true" className="shrink-0" />{t("sc.photoMatches")}
          </span>
        )}
      </div>
      </ViewTransition>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4 min-w-0">
        <h3 className="font-bold text-[1.05rem] sm:text-lg leading-tight">
          {/* First name only: full names are on the profile, and lists stay readable. A long name goes on to a second line
              (it used to be cut to "S…" for people who read with large letters); the age, tick and eye stay together. */}
          <Link href={`/p/${card.id}`} className="block text-ink no-underline after:absolute after:inset-0 after:rounded-[20px] [overflow-wrap:anywhere]">
            {first}, <span className="whitespace-nowrap">{card.age}<CheckedTick on={card.checked} size={17} className="inline-block ml-1.5 align-[-3px]" t={t} />{seen}</span>
          </Link>
        </h3>
        {place && <p className="text-sm text-muted flex items-center gap-1 min-w-0"><MapPin size={14} aria-hidden="true" className="shrink-0 max-sm:hidden" /><span className="truncate">{place}</span></p>}
        {faithWork && <p className="text-sm line-clamp-2">{faithWork}</p>}
        {why.length > 0 && <p className="text-sm font-semibold leading-snug text-ok">{why.join(" · ")}</p>}
        {card.quote && (
          <p className="mt-1.5 font-words text-[1.02rem] leading-snug text-rose-ink [overflow-wrap:anywhere]">
            <span className="sr-only">{t(`pq.${card.quote.q}` as Key)} </span>
            <span className="line-clamp-3">“{card.quote.a}”</span>
          </p>
        )}
        {/* What you can do sits on the bottom edge, so a row of cards lines up. */}
        {(standing || after || ask) && <div className="mt-auto pt-1">{standing}{after}{ask && !card.rel && (
          <AskForm id={card.id} label={t("sv.sendTo", { name: first })} text={t("p.sendInterest")} sending={t("common.sending")}
            sent={t("toast.sent", { name: first })} view={t("toast.view")} />
        )}</div>}
      </div>
    </li>
  );
}
