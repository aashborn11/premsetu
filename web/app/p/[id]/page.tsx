import { tongueText } from "@/lib/tongues";
import { PLANS, pricePaise } from "@/lib/plans";
import { after } from "next/server";
import { HIDE_KEYS, NOTE_KEYS, WA_OPENER_KEYS } from "@/lib/i18n-keys";
import { PhotoMark } from "@/components/photo-mark";
import { markText } from "@/lib/watermark";
import { refText } from "@/lib/ref";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NextPick, PassButton } from "@/components/hide-person";
import { ViewTransition } from "react";
import { notFound } from "next/navigation";
import { ArrowRight, Briefcase, Check, GraduationCap, Ruler, X, SlidersHorizontal, Heart, ShieldCheck, Home as HomeIcon, Camera, HeartHandshake, Languages, Lock, MapPin, MessageSquareQuote, Phone, Flower2, UsersRound, UtensilsCrossed, Eye } from "lucide-react";
import { ago } from "@/lib/ago";
import { z } from "zod";
import { viewProfile, awayPeople, visiblePhones, extraPhotos, getMyProfile, getPrefs, browse, interestsLeft, recordView, viewedMeAt } from "@/lib/data";
import { inCommon, prefFit } from "@/lib/common";
import { forGender, nameProps, phoneLabel, rupees, stateLabel } from "@/lib/fields";
import { cityText, communityText, placeName, placeText, workText } from "@/lib/words";
import { ListenButton } from "@/components/listen-button";
import { getLang, getT } from "@/lib/i18n";
import { WaOpener } from "@/components/wa-opener";
import { PrivateNote } from "@/components/private-note";
import { FamilyAnswers } from "@/components/family-panel";
import { familyVotes } from "@/lib/family";
import { pick, heightText, incomeText, siblingsText, managedText, maritalLabel, optLabel, relLabel, type Key, type T } from "@/lib/i18n-dict";
import { currentViewer } from "@/lib/session";
import { answerInterestAction, hideProfileAction, sendInterestAction, withdrawInterestAction } from "@/app/actions";
import { SaveButton } from "@/components/save-button";
import { ShareButton } from "@/components/share-button";
import { PhotoStrip } from "@/components/photo-strip";
import { Lightbox } from "@/components/lightbox";
import { ActiveBadge } from "@/components/active-badge";
import { Portrait } from "@/components/portrait";
import { Avatar } from "@/components/avatar";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";
import { NoteComposer } from "@/components/note-composer";
import { StickyAct } from "@/components/sticky-act";
import { SuggestionCard } from "@/components/suggestion-card";
import { CheckedTick, ChecksLine } from "@/components/checks-line";
import type { Card } from "@/lib/data";
import { ProfileSafety } from "./profile-safety";
import { AwayPage } from "./away";
import { RecordView } from "@/components/recently-viewed";
import { GunaCard } from "@/components/guna-card";
import { matchWith, myBirth } from "@/lib/astro/store";
import { usesKundali } from "@/lib/faith";
import { ageWindow, type AgeWindow } from "@/lib/age-window";
import { NEEDED_CHECKS } from "@/lib/team-words";
import { RishtaSteps } from "@/components/rishta-steps";
import { talkPoints } from "@/lib/talk";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const [{ id }, t] = await Promise.all([params, getT()]);
  // Link previews (WhatsApp, etc.): public-card facts only, read as a signed-out visitor; the picture is opengraph-image.tsx.
  const view = z.string().uuid().safeParse(id).success ? await viewProfile(null, id) : null;
  const c = view?.kind === "card" ? view.card : null;
  if (!c) return { title: t("p.title"), robots: { index: false } };
  const first = c.name.trim().split(/\s+/)[0] || c.name;
  const head = `${first}, ${c.age}`;
  const line = [placeText(c.city, c.state), c.profession].filter(Boolean).join(" · ");
  return {
    title: head,
    robots: { index: false },
    openGraph: { title: `${head} · PremSetu`, description: line || undefined },
  };
}
export const dynamic = "force-dynamic";

// "Next" walks the same list Browse shows (newest first), so people can keep going without going back.
async function nextAfter(viewer: Viewer, id: string, gender?: string | null, ages?: AgeWindow | null): Promise<Card[]> {
  const list = async (w: AgeWindow) => {
    const { cards } = await browse(viewer, { minAge: w.a, maxAge: w.b, page: 1, sort: "new", size: 60,
      // A visitor looking at a bride goes on to the next bride.
      seek: gender === "female" || gender === "male" ? gender : undefined });
    return { cards, i: cards.findIndex((c) => c.id === id) };
  };
  let { cards, i } = await list(ages ?? { a: 18, b: 80 });
  // Reached from outside the usual ages (a shared link, an ID): go on through everyone.
  if (ages && (i < 0 || cards.length < 2)) ({ cards, i } = await list({ a: 18, b: 80 }));
  if (i < 0) return [];
  // A few in a row: the page skips anyone set aside on this phone.
  return [...cards.slice(i + 1), ...cards.slice(0, i)].slice(0, 8);
}

type Viewer = Awaited<ReturnType<typeof currentViewer>>;
type Like = { id: string; age: number; religion: string | null; state: string | null; gender?: string | null };

/** One tap to a list of people like this one: same religion, a few years either side, the same state when
 *  enough people match. Hidden when the list would hold only this person, so the tap never lands on nothing. */
async function moreLike(viewer: Viewer, who: Like): Promise<{ href: string; n: number } | null> {
  if (!who.religion) return null;
  const minAge = Math.max(18, who.age - 3), maxAge = Math.min(80, who.age + 3);
  const seek: "female" | "male" | undefined = who.gender === "female" || who.gender === "male" ? who.gender : undefined;
  const base = { minAge, maxAge, religion: who.religion, page: 1, sort: "new" as const, seek };
  const others = async (state?: string) => {
    const { cards, total } = await browse(viewer, { ...base, state });
    return total - (cards.some((x) => x.id === who.id) ? 1 : 0);
  };
  let state = who.state ?? undefined;
  let n = state ? await others(state) : 0;
  if (n < 2) { state = undefined; n = await others(); }
  if (n < 1) return null;
  const q = new URLSearchParams({ minAge: String(minAge), maxAge: String(maxAge), religion: who.religion });
  if (state) q.set("state", state);
  if (seek) q.set("seek", seek);
  return { href: `/browse?${q}`, n };
}

function MoreLike({ like, name, t }: { like: { href: string; n: number } | null; name: string; t: T }) {
  if (!like) return null;
  return (
    <Link href={like.href} className="btn btn-quiet btn-sm justify-self-start">
      <UsersRound size={16} aria-hidden="true" />{t("p.moreLike", { name: name.split(" ")[0] ?? name })}
    </Link>
  );
}

async function NextCard({ next, t }: { next: Card; t: T }) {
  return (
      <Link href={`/p/${next.id}`} aria-keyshortcuts="ArrowRight" className="card flex items-center gap-3 p-4 no-underline text-ink hover:border-rose transition-colors group/next">
        <Avatar id={next.id} name={next.name} showPhoto={!!next.photo_shown} size={56} alt="" />
        <span className="grid min-w-0 flex-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">{t("p.next")}<span className="hidden pointer-coarse:inline normal-case tracking-normal font-medium"> · {t("p.swipe")}</span><span className="hidden pointer-fine:inline normal-case tracking-normal font-medium"> · {t("p.key")}</span></span>
          <span className="truncate font-semibold">{next.name.split(" ")[0]}, {next.age}{next.city ? ` · ${cityText(await getLang(), next.city)}` : ""}</span>
        </span>
        <ArrowRight size={20} className="shrink-0 text-rose-ink transition-transform group-hover/next:translate-x-0.5" aria-hidden="true" />
      </Link>
  );
}

export default async function ProfilePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ refused?: string; matched?: string }>;
}) {
  const [{ id }, { refused, matched }] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();
  const viewer = await currentViewer();
  const view = await viewProfile(viewer, id);
  if (!view) {
    // Someone you matched with, whose profile is closed or being read again: say so, and keep the number at hand.
    const away = viewer ? (await awayPeople(viewer.id, "match")).find((m) => m.id === id) : undefined;
    if (away) return <AwayPage m={away} phone={(await visiblePhones(viewer!.id, [id])).get(id)} t={await getT()} />;
    notFound();
  }
  // "Who viewed my profile": noted after the page is sent; the database decides whether it counts.
  if (viewer?.hasProfile && viewer.id !== id) after(() => recordView(viewer.id, id));
  const t = await getT();

  if (view.kind === "card") {
    const c = view.card;
    // Guna Milan is only promised where it means something: their family's custom, and (signed in) yours.
    const [me, wants] = viewer?.hasProfile ? await Promise.all([getMyProfile(viewer.id), getPrefs(viewer.id)]) : [null, null];
    const myFaith = me ? me.religion : c.religion;
    // Each with its own picture: a column of identical padlocks reads as six times "no".
    const LOCKED = [[Camera, t("p.l1")], [MessageSquareQuote, t("p.l2")], [GraduationCap, t("p.l3")], [UsersRound, t("p.l4")],
      ...(usesKundali(c.religion) && usesKundali(myFaith) ? [[Flower2, t("p.l6")] as const] : []), [Heart, t("p.l5")]] as const;
    // Visitors and non-members can keep going too (the same list they can browse).
    const next = !viewer || (viewer.seeking === c.gender && viewer.id !== c.id) ? await nextAfter(viewer, c.id, c.gender, wants ? { a: wants.age_min, b: wants.age_max } : me && ageWindow(me)) : [];
    return (
      <div className="container-page py-8 md:py-12 max-w-4xl">
        {viewer && viewer.id !== c.id && <RecordView viewer={viewer.id} seen={{ id: c.id, name: c.name, age: c.age, city: cityText(await getLang(), c.city) ?? "" }} />}
        <div id="profile-main" className="grid gap-6 md:gap-8">
          {/* No photo to show here, so the arch stays small and the name leads. */}
          <div className="flex items-center gap-5 md:gap-8 has-[.name-long]:max-sm:flex-col has-[.name-long]:max-sm:items-start">
            <ViewTransition name={`ph-${c.id}`} share="morph" default="none">
              <Portrait id={c.id} name={c.name.split(" ")[0] ?? c.name} className="relative h-36 w-28 shrink-0 rounded-t-full rounded-b-2xl md:h-56 md:w-44" textSize="text-5xl md:text-7xl" />
            </ViewTransition>
            <div className="grid min-w-0 gap-1">
              <h1 className="text-[2.4rem] leading-none md:text-6xl [overflow-wrap:anywhere]"><span {...nameProps(c.name)}>{c.name}, {c.age}</span> <CheckedTick on={c.checked} size={24} className="inline-block align-baseline" t={t} /></h1>
              <p className="mt-1 text-lg text-muted">{placeText(c.city, c.state, await getLang())}</p>
              <p className="text-lg">{[relLabel(t, c.religion), workText(await getLang(), c.profession, c.gender)].filter(Boolean).join(" · ")}</p>
              {c.ref && <p className="text-sm text-muted">{t("ref.line")} <span className="font-semibold text-ink tracking-wide">{refText(c.ref)}</span></p>}
            </div>
          </div>
          {viewer?.seeking && viewer.seeking === c.gender && (
            <div className="flex flex-wrap gap-2"><SaveButton id={c.id} saved={view.saved} />
              <ShareButton path={`/p/${c.id}`} label={t("share.btn")} text={t("share.text", { name: c.name, id: refText(c.ref) })} copied={t("share.copied")} wa={t("share.wa")} /></div>
          )}
          {view.received && (
            <section className="card p-5 grid gap-3 border-t-4 border-t-rose" aria-labelledby="rcv-h">
              <h2 id="rcv-h" className="font-sans tracking-normal text-lg font-bold flex gap-2 items-center">
                <HeartHandshake size={19} className="text-rose shrink-0" aria-hidden="true" />{t("p.receivedT", { name: c.name })}
              </h2>
              {view.received.note && (
                <blockquote className="quote whitespace-pre-line [overflow-wrap:anywhere]"><span className="sr-only">{t("p.theirNote")}: </span>{view.received.note}</blockquote>
              )}
              <p className="text-sm text-muted">{t("p.receivedBody")}</p>
              <form action={answerInterestAction} className="grid grid-cols-2 gap-2 sm:max-w-md">
                <input type="hidden" name="id" value={view.received.id} />
                <SubmitButton name="answer" value="accept" className="btn btn-primary"><Heart size={17} aria-hidden="true" />{t("common.accept")}</SubmitButton>
                <ConfirmButton name="answer" value="decline" confirm={t("common.declineSure")} pending={t("common.sending")}>{t("common.decline")}</ConfirmButton>
              </form>
            </section>
          )}
          <div className="card p-6 md:p-8 grid gap-5">
            <div className="grid gap-1.5">
              <h2 className="text-2xl md:text-3xl">{t("p.opensMember", { name: c.name.split(" ")[0] ?? c.name })}</h2>
              {!viewer && <p className="flex items-center gap-2 text-muted"><Lock size={16} className="shrink-0" aria-hidden="true" />{t("p.lockWhy")}</p>}
            </div>
            <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
              {LOCKED.map(([Icon, x]) => (
                <li key={x} className="flex gap-3 items-center text-lg"><Icon size={19} strokeWidth={1.8} className="shrink-0 text-rose" aria-hidden="true" />{x}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3">
              {viewer ? (
                <Link href="/membership" className="btn btn-primary">{t("p.become499", { price: rupees(pricePaise("silver")) })}</Link>
              ) : (
                <>
                  <Link href="/register" className="btn btn-primary">{t("p.create")}</Link>
                  <Link href={`/login?next=/p/${c.id}`} className="btn btn-secondary">{t("p.login")}</Link>
                </>
              )}
            </div>
            {/* What it costs, before the form and not after it. */}
            {!viewer && <p className="text-sm text-muted">{t("p.lockCost", { reg: rupees(pricePaise("registration")), plan: rupees(pricePaise("silver")), n: PLANS.silver.months })}</p>}
          </div>
          {next.length > 0 && <NextPick viewer={viewer?.id ?? null} people={next.map((c) => ({ id: c.id, card: <NextCard key={c.id} next={c} t={t} /> }))} targetId="profile-main" />}
          {next.length > 0 && <MoreLike like={await moreLike(viewer, c)} name={c.name} t={t} />}
          {viewer?.hasProfile && viewer.id !== c.id && <ProfileSafety id={c.id} first={c.name} />}
        </div>
      </div>
    );
  }

  const { profile: p, checks, phone, interest, interestMine, interestId, note, saved } = view;
  const family = saved && viewer ? (await familyVotes(viewer.id)).get(p.id) : undefined;
  const first = p.full_name.split(" ")[0];
  const own = viewer?.id === p.id;
  const checked = NEEDED_CHECKS.every((k) => checks.includes(k));
  const mine = !own && viewer?.hasProfile ? await getMyProfile(viewer.id) : null;
  const kundali = usesKundali(p.religion) && usesKundali(mine?.religion, !own && viewer?.hasProfile ? !!(await myBirth(viewer.id))?.place : false);
  const extras = viewer && p.photo_path && p.photo_ok ? await extraPhotos(viewer.id, p.id) : [];
  const groups: { title: string; rows: [string, string | null][] }[] = [
    { title: t("p.secBasics"), rows: [
      [t("p.height"), heightText(t, p.height_cm)],
      [t("p.marital"), maritalLabel(t, p.marital_status, p.gender)],
      [t("p.tongue"), tongueText(await getLang(), p.mother_tongue)],
      [t("p.diet"), optLabel(t, p.diet)],
      [t("p.smokes"), p.smokes ? t(`hb.${p.smokes}` as Key) : null],
      [t("p.drinks"), p.drinks ? t(`hb.${p.drinks}` as Key) : null],
    ] },
    { title: t("p.secWork"), rows: [
      [t("p.education"), p.education],
      [t("p.work"), workText(await getLang(), p.profession, p.gender)],
      [t("p.income"), incomeText(t, p.annual_income_lakh)],
      [t("p.moves"), p.moves ? t(`mv.${p.moves}` as Key) : null],
    ] },
    { title: t("p.secFamily"), rows: [
      [t("p.religion"), [relLabel(t, p.religion), communityText(await getLang(), p.community)].filter(Boolean).join(", ") || null],
      [t("p.family"), optLabel(t, p.family_type)],
      [t("p.father"), workText(await getLang(), p.father_work)],
      [t("p.mother"), workText(await getLang(), p.mother_work, "female")],
      [t("p.siblings"), siblingsText(t, p.brothers, p.sisters)],
      [t("p.manglik"), optLabel(t, p.manglik)],
    ] },
  ];
  const showPhoto = !!p.photo_path && p.photo_ok;
  const glance = ([
    [Ruler, [heightText(t, p.height_cm, false), maritalLabel(t, p.marital_status, p.gender)]],
    [Flower2, [relLabel(t, p.religion), communityText(await getLang(), p.community), tongueText(await getLang(), p.mother_tongue)]],
    [GraduationCap, [p.education]],
    [Briefcase, [workText(await getLang(), p.profession, p.gender)]],
  ] as [typeof Ruler, (string | null | undefined)[]][])
    // A community and a mother tongue are often the same word (Gujarati, Gujarati): said once.
    .map(([icon, xs]) => [icon, [...new Set(xs.filter(Boolean))].join(" · ")] as const).filter(([, x]) => x);
  const shared = mine ? inCommon(mine, p) : [];
  const left = viewer?.isMember && view.interest === "none" ? await interestsLeft(viewer.id) : 99;
  // A good Guna Milan is a natural first line for families: offered as an opener when it is 24 or more (a "good match" on the card).
  const guna = viewer?.isMember && !own && view.interest === "none" ? await matchWith(viewer.id, p.id) : null;
  const gunaTotal = guna && typeof guna === "object" && guna.total >= 24 ? guna.total : null;
  // How this person sits against the viewer's own "who I'm looking for" settings, if they set any.
  const prefs = mine ? await getPrefs(viewer!.id) : null;
  const fit = prefs ? prefFit(prefs, p) : [];
  const next = viewer?.isMember && !own && viewer.seeking === p.gender ? await nextAfter(viewer, p.id, null, prefs ? { a: prefs.age_min, b: prefs.age_max } : mine && ageWindow(mine)) : [];
  // They looked at my profile too: a gentle nudge to send interest.
  const sawMe = viewer?.isMember && !own ? await viewedMeAt(viewer.id, p.id) : null;
  const pageLang = await getLang();
  const fitText = (k: (typeof fit)[number]["kind"]) =>
    k === "age" ? t("pf.age", { n: p.age }) : k === "religion" ? relLabel(t, p.religion) ?? ""
    : k === "marital" ? maritalLabel(t, p.marital_status, p.gender) ?? ""
    : k === "manglik" ? optLabel(t, p.manglik ?? "dont_know") ?? ""
    : k === "height" ? heightText(t, p.height_cm, false) ?? t("pf.noHeight")
    : k === "community" ? communityText(pageLang, p.community) || t("pf.noCommunity")
    : k === "veg" ? optLabel(t, p.diet) ?? t("pf.noDiet")
    : p.state ? stateLabel(pageLang, p.state) : "";
  const sharedIcon = { place: MapPin, tongue: Languages, religion: Flower2, diet: UtensilsCrossed, family: HomeIcon } as const;
  const sharedText = (c: (typeof shared)[number]) =>
    c.kind === "place" ? t("cm.place", { x: placeName(pageLang, c.value) })
    : c.kind === "tongue" ? t("cm.tongue", { x: tongueText(pageLang, c.value) ?? c.value })
    : c.kind === "religion" ? relLabel(t, c.value) ?? c.value
    : optLabel(t, c.value) ?? c.value;

  // Matched: the number, a first message and the safety line. Beside the profile on a computer, right under the photo on a phone.
  const reach = interest === "matched" && phone ? (
    <>
      <a href={`tel:${phone}`} className="btn btn-primary btn-lg"><Phone size={18} aria-hidden="true" /> {phoneLabel(phone)}</a>
      <WaOpener phone={phone} name={first!} s={pick(await getLang(), WA_OPENER_KEYS)} linkClass="btn btn-secondary btn-lg" />
      <p className="text-sm text-muted flex gap-1.5 items-start">
        <ShieldCheck size={16} aria-hidden="true" className="shrink-0 mt-0.5 text-ok" />
        <span>{t("sf.line")} <Link href="/safety" className="font-semibold">{t("sf.link")}</Link></span>
      </p>
    </>
  ) : null;

  return (
    <div className="container-page py-8 md:py-10 grid gap-6 lg:gap-8 lg:grid-cols-[1fr_21rem] items-start">
      <article id="profile-main" className="grid gap-6">
        {viewer && !own && <RecordView viewer={viewer.id} seen={{ id: p.id, name: p.full_name, age: p.age, city: cityText(await getLang(), p.city) ?? "" }} />}
        {matched === "1" && interest === "matched" && (
          <section className="relative overflow-hidden rounded-[24px] night-panel text-white shadow-glow" aria-labelledby="matched-h" role="status">
            {/* The bridge at evening: across the top on phones, fading into the panel on the right on a computer. */}
            <Image src="/art/scenes/match-night.webp" alt="" width={1200} height={720} priority sizes="(min-width: 768px) 34rem, 100vw"
              className="block w-full aspect-[5/3] object-cover [mask-image:linear-gradient(to_bottom,#000_72%,transparent)] md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[58%] md:aspect-auto md:[mask-image:linear-gradient(to_right,transparent,#000_48%)]" />
            <div className="relative grid gap-3 px-6 pb-6 -mt-8 md:mt-0 md:max-w-[52%] md:p-8 md:pr-0">
            {/* One short confetti burst (skipped with reduced motion). */}
            <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-16 motion-reduce:hidden">
              {Array.from({ length: 16 }, (_, i) => {
                const a = (i / 16) * Math.PI * 2;
                const d = 110 + (i % 4) * 28;
                return <span key={i} className="confetti" style={{ "--x": `${Math.round(Math.cos(a) * d)}px`, "--y": `${Math.round(Math.sin(a) * d * 0.7)}px`,
                  "--r": `${(i * 47) % 360}deg`, background: ["#fff", "#ffd27a", "#ffb3c9", "#ff9a6b"][i % 4], animationDelay: `${(i % 3) * 40}ms` } as React.CSSProperties} />;
              })}
            </span>
            {mine && (
              <div className="flex items-center" aria-hidden="true">
                <span className="rounded-full ring-4 ring-white/85 -rotate-6 shadow-lg"><Avatar id={mine.id} name={mine.full_name} showPhoto={!!mine.photo_path} size={76} alt="" /></span>
                <span className="relative z-10 -mx-3 grid place-items-center size-11 rounded-full bg-white text-[#8e2a3b] shadow-lg heart-pop"><Heart size={22} fill="currentColor" /></span>
                <span className="rounded-full ring-4 ring-white/85 rotate-6 shadow-lg"><Avatar id={p.id} name={p.full_name} showPhoto={showPhoto} size={76} alt="" /></span>
              </div>
            )}
            <h2 id="matched-h" className="scroll-mt-28 text-4xl md:text-5xl font-semibold text-white">{t("mt.title")}</h2>
            <p className="text-lg text-white max-w-sm">{t("mt.body", { name: first! })}</p>
            {phone && <p className="text-xl font-bold tracking-wide tabular-nums select-all">{phoneLabel(phone)}</p>}
            {phone && (
              <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-start">
                <a href={`tel:${phone}`} className="btn btn-lg btn-on-dark btn-wrap"><Phone size={18} aria-hidden="true" />{t("mt.call", { name: first! })}</a>
                <WaOpener phone={phone} name={first!} s={pick(await getLang(), WA_OPENER_KEYS)} dark linkClass="btn btn-lg border-white/50 text-white hover:bg-white/10" />
              </div>
            )}
            <p className="text-sm text-white/85 flex gap-1.5 items-start">
              <ShieldCheck size={16} aria-hidden="true" className="shrink-0 mt-0.5" />
              <span>{t("sf.line")} <Link href="/safety" className="text-white font-semibold">{t("sf.link")}</Link></span>
            </p>
            </div>
          </section>
        )}
        {refused && interest === "none" && (
          <p className="notice notice-warn" role="alert">
            {refused === "note" ? t("err.contact") : t("p.refused")}
          </p>
        )}
        {own && (
          <p className="notice notice-info">
            {t("p.ownA")} <Link href="/me/edit" className="font-semibold">{t("p.ownB")}</Link>
          </p>
        )}
        <div className="card p-2 sm:p-3 grid gap-5 sm:grid-cols-[17rem_1fr] md:grid-cols-[19rem_1fr] items-start">
          <Lightbox labels={{ close: t("lb.close"), prev: t("lb.prev"), next: t("lb.next"), of: t("lb.of") }} mark={markText(viewer?.ref)}>
          <div className="grid gap-2">
            <ViewTransition name={`ph-${p.id}`} share="morph" default="none">
            <div className="relative aspect-square sm:aspect-[4/5] rounded-t-[999px] rounded-b-[14px] overflow-hidden bg-sunken outline outline-1 outline-offset-[3px] outline-gold">
              {showPhoto ? (
                <>
                <Portrait id={p.id} name={p.full_name} className="absolute inset-0" textSize="text-7xl" />
                <a href={`/api/photo/${p.id}?v=${new Date(p.updated_at).getTime()}`} target="_blank" rel="noopener" data-lightbox className="absolute inset-0 cursor-zoom-in">
                  {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser */}
                  <img
                    src={`/api/photo/${p.id}?v=${new Date(p.updated_at).getTime()}`}
                    alt={t("sc.photoOf", { name: p.full_name })}
                    className="absolute inset-0 size-full object-cover select-none [-webkit-touch-callout:none]"
                    draggable={false}
                  />
                  <PhotoMark text={markText(viewer?.ref)} />
                </a>
                </>
              ) : (
                <Portrait id={p.id} name={p.full_name} className="absolute inset-0" textSize="text-7xl" />
              )}
              {p.photo_path && !p.photo_ok && (
                <span className="badge badge-glass absolute bottom-3 left-3 right-3 justify-center text-muted"><Lock size={13} aria-hidden="true" />{t("sc.photoMatches")}</span>
              )}
              {!p.photo_path && (
                <span className="badge badge-glass absolute bottom-3 left-3 right-3 justify-center text-muted"><Camera size={13} aria-hidden="true" />{t("sc.noPhoto")}</span>
              )}
            </div>
            </ViewTransition>
            {extras.length > 0 && (
              <section aria-labelledby="more-photos" className="grid gap-1.5">
                <h2 id="more-photos" className="sr-only">{t("p.morePhotos")}</h2>
                <PhotoStrip profileId={p.id} ids={extras} size={64} label={(n) => t("p.photoN", { n, name: p.full_name })} />
              </section>
            )}
          </div>
          </Lightbox>
          <div className="grid gap-4 p-3 sm:p-4 sm:pl-2 content-start">
            <div className="grid gap-1.5">
              {!own && <ActiveBadge days={p.active_days} t={t} />}
              <h1 className="text-4xl md:text-5xl font-semibold flex flex-wrap items-center gap-x-2">
                <span {...nameProps(p.full_name)}>{p.full_name}</span>
                <CheckedTick on={checked} size={26} t={t} />
              </h1>
              <p className="text-lg text-muted flex items-center gap-1.5"><MapPin size={18} aria-hidden="true" className="shrink-0" />{p.age} · {placeText(p.city, p.state, await getLang())}</p>
              {/* What families ask first, before anyone scrolls: height, faith, studies, work. */}
              <ul className="grid gap-1.5 py-1.5 text-lg leading-snug">
                {glance.map(([Icon, text]) => (
                  <li key={text} className="flex items-start gap-2.5"><Icon size={18} className="mt-1 shrink-0 text-rose" aria-hidden="true" /><span className="[overflow-wrap:anywhere]">{text}</span></li>
                ))}
              </ul>
              {managedText(t, p.managed_by, p.gender) && <p className="text-sm text-muted">{managedText(t, p.managed_by, p.gender)}</p>}
              <p className="text-sm text-muted">{t("ref.line")} <span className="font-semibold text-ink tracking-wide">{refText(p.ref)}</span></p>
              {sawMe && (
                <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-rose-soft text-rose-ink px-3 py-1 text-sm font-semibold">
                  <Eye size={15} aria-hidden="true" />{t("pvw.saw", { when: ago(t, sawMe).toLowerCase() })}
                </p>
              )}
            </div>
            {p.about && (
              <section className="grid gap-2 mt-1" aria-labelledby="about">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="about" className="text-base">{t("p.about")}</h2>
                  <ListenButton text={p.about} labels={{ listen: t("ls.listen"), stop: t("ls.stop") }} />
                </div>
                <p className="whitespace-pre-line font-words text-[1.35rem] leading-relaxed">{p.about}</p>
              </section>
            )}
          </div>
        </div>
        {reach && matched !== "1" && (
          <section id="reach" className="card p-5 grid gap-3 border-t-4 border-t-rose scroll-mt-20 lg:hidden" aria-label={t("p.contactT", { name: first! })}>
            <p className="badge badge-ok justify-self-start text-sm py-1 px-3"><HeartHandshake size={15} aria-hidden="true" />{t("p.match")}</p>
            {reach}
          </section>
        )}
        <ChecksLine done={checks} t={t} />
        {/* The person first; how far the two families have come sits right under them. */}
        {interest === "matched" && (
          <RishtaSteps id={p.id} title={t("rs.title")} doneLabel={t("rs.done")}
            steps={[t("rs.s1"), t("rs.s2"), t("rs.s3"), t("rs.s4"), t("rs.s5")]} next={t("rs.next", { step: "{step}" })} all={t("rs.all")}
            a={<Avatar id={mine?.id ?? viewer!.id} name={mine?.full_name ?? viewer!.firstName ?? ""} showPhoto={!!mine?.photo_path} size={48} alt="" />}
            b={<Avatar id={p.id} name={p.full_name} showPhoto={showPhoto} size={48} alt="" />}
            finish={(
              <div className="grid gap-3 rounded-2xl bg-marigold-soft p-5 text-center justify-items-center animate-rise">
                <h3 className="font-display text-2xl">{t("rf.title")}</h3>
                {viewer!.status === "hidden" ? <p>{t("rf.closed")}</p> : <>
                  <p className="max-w-prose">{t("rf.body", { name: first! })}</p>
                  <form action={hideProfileAction}><input type="hidden" name="fixed" value="1" />
                    <SubmitButton className="btn btn-primary btn-wrap" pending={t("me.hiding")}>{t("rf.close")}</SubmitButton></form>
                </>}
              </div>
            )} />
        )}
        {interest === "matched" && mine && (
          <section className="card p-5 sm:p-6 grid gap-3" aria-labelledby="talk-h">
            <div className="grid gap-1">
              <h2 id="talk-h" className="text-xl font-semibold">{t("tk.title")}</h2>
              <p className="text-muted">{t("tk.lead")}</p>
            </div>
            <ul className="grid divide-y divide-line">
              {talkPoints(mine, p, await getLang()).map((x) => <li key={x.key} className="py-3 text-lg leading-snug [overflow-wrap:anywhere]">{t(x.key, { name: first!, ...x.vars })}</li>)}
            </ul>
          </section>
        )}
        {/* Their own words come before any score or table. */}
        {(p.prompts ?? []).length > 0 && (
          <section className="grid gap-x-10 gap-y-6 px-1 py-2 sm:px-3 md:grid-cols-2" aria-labelledby="prompts">
            <h2 id="prompts" className="sr-only">{t("p.l2")}</h2>
            {p.prompts.map((x, i) => (
              <figure key={x.q} className={`grid gap-1.5 content-start border-t-2 border-gold pt-4 ${p.prompts.length % 2 === 1 && i === p.prompts.length - 1 ? "md:col-span-2" : ""}`}>
                <figcaption className="font-bold text-rose-ink">{forGender(t(`pq.${x.q}` as Key), p.gender)}</figcaption>
                <blockquote className="font-words text-[1.6rem] leading-snug whitespace-pre-line [overflow-wrap:anywhere]">{x.a}</blockquote>
              </figure>
            ))}
          </section>
        )}
        {(shared.length > 0 || fit.length > 0) && (
          <section className="relative overflow-hidden rounded-[20px] bg-blush border border-rose/20 p-5 grid gap-4" aria-labelledby={shared.length ? "common" : "fit"}>
            {shared.length > 0 && (
              <div className="grid gap-3">
                <h2 id="common" className="text-[1.4rem] font-semibold">{t("cm.title")}</h2>
                <ul className="flex flex-wrap gap-2">
                  {shared.map((c) => {
                    const Icon = sharedIcon[c.kind];
                    return (
                      <li key={c.kind} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm font-semibold shadow-card">
                        <Icon size={15} className="text-rose" aria-hidden="true" />{sharedText(c)}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {fit.length > 0 && (
              <div className={`grid gap-2.5 ${shared.length ? "border-t border-rose/15 pt-4" : ""}`}>
                <div className="flex items-center justify-between gap-3">
                  <h2 id="fit" className="font-semibold flex items-center gap-2">
                    <SlidersHorizontal size={16} className="text-rose shrink-0" aria-hidden="true" />{t("pf.title")}
                  </h2>
                  {fit.length > 1 && <span className="text-sm font-semibold text-muted shrink-0">{t("pf.count", { n: fit.filter((f) => f.ok).length, total: fit.length })}</span>}
                </div>
                <ul className="flex flex-wrap items-center gap-2">
                  {fit.map((f) => (
                    <li key={f.kind} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${f.ok ? "bg-surface text-rose-ink shadow-card" : "border border-dashed border-line-strong text-muted"}`}>
                      {f.ok ? <Check size={15} strokeWidth={2.5} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
                      {fitText(f.kind)}<span className="sr-only"> ({f.ok ? t("pf.yes") : t("pf.no")})</span>
                    </li>
                  ))}
                  <li><Link href="/me/preferences" className="text-sm px-1">{t("pf.edit")}</Link></li>
                </ul>
              </div>
            )}
          </section>
        )}
        {viewer && !own && <GunaCard viewer={viewer} otherId={p.id} name={first ?? p.full_name} t={t} lang={await getLang()} relevant={kundali} said={p.manglik} />}
        <section className="grid gap-4" aria-labelledby="details">
          <h2 id="details" className="text-3xl">{t("p.details")}</h2>
          {/* Everything open, once: family and faith are what families come to read. */}
          <div className="card grid gap-x-10 gap-y-7 p-5 sm:p-7 md:grid-cols-2">
            {groups.map((g) => {
              const rows = g.rows.filter(([, v]) => v);
              if (!rows.length) return null;
              return (
                <div key={g.title} className="grid gap-1 content-start last:md:col-span-2 last:md:[&>dl]:grid-cols-2 last:md:[&>dl]:gap-x-10">
                  <h3 className="font-bold text-lg text-rose-ink">{g.title}</h3>
                  <dl className="grid">
                    {rows.map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[min(8.5rem,42%)_minmax(0,1fr)] gap-3 border-b border-line py-2.5"><dt className="text-muted">{k}</dt><dd className="font-semibold [overflow-wrap:anywhere]">{v}</dd></div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </div>
        </section>
        {next.length > 0 && <NextPick viewer={viewer?.id ?? null} people={next.map((c) => ({ id: c.id, card: <NextCard key={c.id} next={c} t={t} /> }))} targetId="profile-main" />}
        {next.length > 0 && <MoreLike like={await moreLike(viewer, p)} name={first ?? p.full_name} t={t} />}
      </article>

      {/* Phones: the next step stays in reach while reading (the full form is lower down). */}
      {/* A match: the number is the next step, so it stays in reach too. It leads to the panel (not straight to
          tel:) so the safety line next to the number is always seen first. */}
      {!own && ((viewer?.isMember && (interest === "none" || interest === "received")) || (interest === "matched" && !!phone)) && (
        <div className="lg:hidden h-10 order-last" aria-hidden="true" />
      )}
      {!own && ((viewer?.isMember && (interest === "none" || interest === "received")) || (interest === "matched" && !!phone && matched !== "1")) && (
        <StickyAct targetId={interest === "matched" ? "reach" : "act"}>
          {interest === "none" ? (
            // It does what it says: one tap sends. The note is the smaller second choice, lower on the page.
            <div className="pointer-events-auto flex w-full gap-2 md:max-w-md">
              <PassButton round viewer={viewer!.id} id={p.id} name={first!} next={next.map((c) => c.id)} s={pick(await getLang(), HIDE_KEYS)} />
              <form action={sendInterestAction} className="flex-1 min-w-0">
                <input type="hidden" name="to" value={p.id} />
                <SubmitButton className="btn btn-primary btn-lg w-full px-3 shadow-[var(--shadow-glow)]" pending={t("common.sending")} label={t("sv.sendTo", { name: first! })}>
                  <HeartHandshake size={19} className="shrink-0" aria-hidden="true" /><span className="truncate">{t("p.sendInterest")}</span>
                </SubmitButton>
              </form>
              <a href="#act" className="btn btn-secondary btn-lg shrink-0 px-4 shadow-card" aria-label={t("p.noteLabel")}><MessageSquareQuote size={20} aria-hidden="true" /></a>
            </div>
          ) : (
            <a href={interest === "matched" ? "#reach" : "#act"} className="pointer-events-auto btn btn-primary btn-lg w-full md:max-w-md shadow-[var(--shadow-glow)]">
              {interest === "matched" ? <Phone size={19} aria-hidden="true" /> : <HeartHandshake size={19} aria-hidden="true" />}
              {t(interest === "matched" ? "p.contactT" : "p.receivedT", { name: first! })}
            </a>
          )}
        </StickyAct>
      )}

      {own && (() => {
        // How this profile shows up in other people's lists. Built from the owner's own row, using the
        // same rules the card queries apply: members see the photo unless it is for matches only;
        // visitors and non-members get the public card (no photo, height or prompt).
        const card: Card = {
          id: p.id, name: first ?? p.full_name, age: p.age, city: p.city, state: p.state, religion: p.religion,
          profession: p.profession, education: p.education, height_cm: p.height_cm, gender: p.gender,
          has_photo: !!p.photo_path, photo_shown: !!p.photo_path && p.photo_visibility !== "matches",
          photo_for_matches: p.photo_visibility === "matches", checked, active_days: 0, quote: p.prompts?.[0] ?? null,
        };
        return (
          <aside className="grid gap-3 lg:sticky lg:top-24" aria-labelledby="preview-h">
            <div className="grid gap-1">
              <h2 id="preview-h" className="font-sans tracking-normal font-bold text-lg">{t("yl.title")}</h2>
              <p className="text-sm text-muted">{p.status === "approved" ? t("yl.body") : t("yl.notLive")}</p>
            </div>
            {/* The visitor card is a wide row (letter tile beside the words), so it never shares a phone's width. */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <figure className="grid gap-1.5 content-start max-w-56">
                <figcaption className="eyebrow">{t("yl.members")}</figcaption>
                <ul className="grid"><SuggestionCard card={card} isMember morph={false} /></ul>
              </figure>
              <figure className="grid gap-1.5 content-start">
                <figcaption className="eyebrow">{t("yl.others")}</figcaption>
                <ul className="grid"><SuggestionCard card={{ ...card, active_days: null, quote: null }} isMember={false} morph={false} /></ul>
              </figure>
            </div>
            <Link href="/me/account#photo-vis" className="text-sm font-semibold">{t("yl.privacy")}</Link>
          </aside>
        );
      })()}

      {!own && (
        <aside id="act" className="grid gap-4 lg:sticky lg:top-24 scroll-mt-2">
          {!(matched === "1" && interest === "matched" && phone) && <div className={`card p-5 grid gap-3 border-t-4 border-t-rose ${reach ? "max-lg:hidden" : ""}`}>
            {interest === "matched" ? (
              <>
                <p className="badge badge-ok justify-self-start text-sm py-1 px-3"><HeartHandshake size={15} aria-hidden="true" />{t("p.match")}</p>
                <p>{t("p.matchBody")}</p>
                {phone ? (
                  reach
                ) : (
                  <p className="text-muted">{viewer?.isMember ? t("p.phoneNone") : t("p.phoneLater")}</p>
                )}
              </>
            ) : interest === "sent" ? (
              <>
                <p className="badge badge-warn justify-self-start">{t("p.sentBadge")}</p>
                <p className="text-muted">{t("p.sentBody", { name: first! })}</p>
                {note && <blockquote className="quote"><span className="sr-only">{t("p.yourNote")}: </span>{note}</blockquote>}
                <Link href="/browse" className="btn btn-secondary">{t("p.moreRound")}</Link>
                <form action={withdrawInterestAction}>
                  <input type="hidden" name="id" value={interestId ?? ""} />
                  <SubmitButton className="btn btn-quiet" pending={t("p.withdrawing")}>{t("p.withdraw")}</SubmitButton>
                </form>
              </>
            ) : interest === "received" ? (
              <>
                <p className="font-semibold">{t("p.receivedT", { name: first! })}</p>
                {note && <blockquote className="quote"><span className="sr-only">{t("p.theirNote")}: </span>{note}</blockquote>}
                <p className="text-muted">{t("p.receivedBody")}</p>
                <form action={answerInterestAction} className="grid grid-cols-2 gap-2">
                  <input type="hidden" name="id" value={interestId ?? ""} />
                  <SubmitButton name="answer" value="accept" className="btn btn-primary"><Heart size={17} aria-hidden="true" />{t("common.accept")}</SubmitButton>
                  <ConfirmButton name="answer" value="decline" confirm={t("common.declineSure")} pending={t("common.sending")}>{t("common.decline")}</ConfirmButton>
                </form>
              </>
            ) : interest === "declined" ? (
              // A "not now" is not the end of the page: whoever said it may change their mind, the other one gets a way on.
              interestMine || !viewer?.isMember ? (
                <>
                  <p>{t(interestMine ? "ev.theyNo" : "ev.youNo", { name: first! })}.</p>
                  {interestMine && <p className="text-sm text-muted">{t("p.theyNoBody")}</p>}
                  <Link href="/browse" className="btn btn-secondary">{t("p.moreRound")}</Link>
                </>
              ) : (
                <>
                  <p>{t("ev.youNo", { name: first! })}.</p>
                  <p className="text-sm text-muted">{t("p.youNoBody", { name: first! })}</p>
                  <form action={sendInterestAction} className="grid">
                    <input type="hidden" name="to" value={p.id} />
                    <SubmitButton className="btn btn-secondary w-full" pending={t("common.sending")}><HeartHandshake size={18} aria-hidden="true" />{t("p.sendInterest")}</SubmitButton>
                  </form>
                </>
              )
            ) : viewer?.isMember ? (
              <>
                <p className="text-muted">{t("p.like", { name: first! })}</p>
                <form action={sendInterestAction} className="grid gap-3">
                  <input type="hidden" name="to" value={p.id} />
                  <NoteComposer label={t("p.noteLabel")} hint={t("p.noteHint")} placeholder={t("p.notePh")} startersLabel={t("ns.title")} contactWarning={t("err.contact")} open={refused === "note"}
                    starters={[
                      t("ns.hello", { name: first! }),
                      ...(p.prompts ?? []).slice(0, 1).map((x) => t("ns.prompt", { q: forGender(t(`pq.${x.q}` as Key), p.gender).replace(/…$/, "") })),
                      ...shared.slice(0, 1).map((c) => t("ns.common", { x: sharedText(c) })),
                      ...(gunaTotal ? [t("ns.guna", { n: gunaTotal % 1 ? gunaTotal.toFixed(1) : gunaTotal })] : []),
                      t("ns.talk"),
                    ]} />
                  <SubmitButton className="btn btn-primary w-full" pending={t("common.sending")}>{t("p.sendInterest")}</SubmitButton>
                  {left <= 5 && <p className="text-sm text-muted text-center" role="status">{left === 0 ? t("p.leftNone") : t("p.leftToday", { n: left })}</p>}
                </form>
                {viewer.seeking === p.gender && <PassButton viewer={viewer.id} id={p.id} name={first!} next={next.map((c) => c.id)} s={pick(pageLang, HIDE_KEYS)} />}
              </>
            ) : (
              <Link href="/membership" className="btn btn-primary">{t("p.becomeToSend")}</Link>
            )}
          </div>}
          {viewer?.seeking === p.gender && (
            <div className="grid gap-2">
              <SaveButton id={p.id} saved={saved} className="btn btn-secondary w-full" />
              <ShareButton path={`/p/${p.id}`} label={t("share.btn")} text={t("share.text", { name: first!, id: refText(p.ref) })} copied={t("share.copied")} wa={t("share.wa")} className="btn btn-secondary w-full" />
            </div>
          )}
          {family?.length ? (
            <div className="grid gap-2 rounded-2xl bg-marigold-soft/70 p-4">
              <p className="text-sm font-bold">{t("fam.said")}</p>
              <FamilyAnswers t={t} votes={family} />
            </div>
          ) : null}
          {viewer && !own && viewer.seeking === p.gender && <PrivateNote viewer={viewer.id} id={p.id} s={pick(await getLang(), NOTE_KEYS)} />}
          <ProfileSafety id={p.id} first={first!} />
        </aside>
      )}
    </div>
  );
}
