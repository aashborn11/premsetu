import { cityText, placeName, workText } from "@/lib/words";
import { gunaScores, myBirth } from "@/lib/astro/store";
import { RECENT_KEYS } from "@/lib/i18n-keys";
import { refText } from "@/lib/ref";
import { usesKundali } from "@/lib/faith";
import { ageWindow } from "@/lib/age-window";
import { BUSINESS } from "@/lib/business";
import type { Metadata } from "next";
import Link from "next/link";
import { awayPeople, countForPrefs, getMyProfile, myOpenCallback, getEmailPrefs, getPrefs, missingFields, myExtraPaths, myViewCount, myViewers, myReviewReply, myInterests, myShortlist, savedIds, suggestions, visiblePhones, type InterestRow } from "@/lib/data";
import { whatsappLink, nameProps } from "@/lib/fields";
import { Mark } from "@/components/mark";
import { SuggestionCard } from "@/components/suggestion-card";
import { GoneSweep } from "@/components/hide-person";
import { requireViewer } from "@/lib/session";
import {
  answerInterestAction, hideProfileAction, requestCallbackAction, sendInterestAction, quickPrefsAction, widenPrefsAction, submitForReviewAction, unhideProfileAction, withdrawInterestAction,
} from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState } from "@/components/empty-state";
import { AwayNote } from "@/components/away-note";
import { MeTabs } from "@/components/me-tabs";
import { Mail, Crown, Camera, Check, Eye, EyeOff, FileText, Pencil, Heart, ChevronRight, MessageCircle, MessageSquareQuote, Phone, Wand2, HeartHandshake, Send, Shield, SlidersHorizontal, Sparkles, UserCog, UsersRound } from "lucide-react";
import { getLang, getT } from "@/lib/i18n";
import { RecentlyViewed } from "@/components/recently-viewed";
import { pick, listText, relLabel, type Lang, type T } from "@/lib/i18n-dict";
import { inCommon, type CommonFacts } from "@/lib/common";
import { WIDEN_KINDS, canWiden, widen } from "@/lib/widen";
import { ReviewReplyCard } from "@/components/review-reply";
import { ago, daysSince, daysUntil } from "@/lib/ago";
import { pricePaise } from "@/lib/plans";
import { rupees } from "@/lib/fields";
import { InstallApp } from "@/components/install-app";
import { RishtaNext } from "@/components/rishta-steps";

// One-tap age ranges for a first preference (the same as the quick ranges on the preferences page).
const QUICK_AGES: [number, number][] = [[21, 25], [25, 30], [28, 33], [30, 35], [35, 45]];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.title"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

async function Person({ r, children, when, under }: { r: InterestRow; children?: React.ReactNode; when?: boolean; /** One more line under the name. */ under?: React.ReactNode }) {
  const [t, lang] = [await getT(), await getLang()];
  return (
    <li className="flex flex-wrap items-center gap-3 py-3.5">
      <Avatar id={r.other_id} name={r.name} showPhoto={r.photo_shown} size={52} alt={t("sc.photoOf", { name: r.name })} />
      {/* At least ~10rem for the name: on narrow phones the status and buttons wrap below instead of squeezing it. */}
      <div className="grid min-w-0 flex-1 basis-40">
        <Link href={`/p/${r.other_id}`} className="font-bold text-ink no-underline hover:underline [overflow-wrap:anywhere]">{r.name}, {r.age}</Link>
        {(r.city || when) && <span className="text-sm text-muted">{[cityText(lang, r.city), when ? ago(t, r.created_at) : null].filter(Boolean).join(" · ")}</span>}
        {under}
        {r.note && <blockquote className="quote mt-1">{r.note}</blockquote>}
      </div>
      {children}
    </li>
  );
}

/** Someone who sent you interest: photo-first, their note as a speech bubble, two big answers (like Hinge's Likes). */
async function Received({ r, mine }: { r: InterestRow; mine: CommonFacts }) {
  const [t, lang] = [await getT(), await getLang()];
  // Only public-card facts on both sides, so nothing here is new to the viewer.
  const shared = inCommon(mine, { city: r.city, state: r.state, religion: r.religion, mother_tongue: null, diet: null, family_type: null });
  return (
    <li className="py-4 grid gap-3">
      <div className="flex items-center gap-3">
        <Link href={`/p/${r.other_id}`} className="shrink-0 rounded-[18px] no-underline" tabIndex={-1} aria-hidden="true">
          <Avatar id={r.other_id} name={r.name} showPhoto={r.photo_shown} size={68} rounded="card" alt="" />
        </Link>
        <div className="grid min-w-0">
          <Link href={`/p/${r.other_id}`} className="font-bold text-lg text-ink no-underline hover:underline [overflow-wrap:anywhere]">{r.name}, {r.age}</Link>
          <span className="text-sm text-muted">{[cityText(lang, r.city), ago(t, r.created_at)].filter(Boolean).join(" · ")}</span>
          {(r.religion || r.profession) && (
            <span className="text-sm text-muted">{[r.religion ? relLabel(t, r.religion) ?? r.religion : null, workText(lang, r.profession, r.gender)].filter(Boolean).join(" · ")}</span>
          )}
        </div>
      </div>
      {shared.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("cm.title")}>
          {shared.map((c) => (
            <li key={c.kind} className="inline-flex items-center gap-1.5 rounded-full bg-rose-soft text-rose-ink px-2.5 py-1 text-xs font-semibold">
              {c.kind === "place" ? t("cm.place", { x: placeName(lang, c.value) }) : relLabel(t, c.value) ?? c.value}
            </li>
          ))}
        </ul>
      )}
      {r.note && (
        <blockquote className="relative rounded-2xl rounded-tl-md bg-blush px-4 py-3 text-ink whitespace-pre-line [overflow-wrap:anywhere]">
          <span className="sr-only">{t("rc.note", { name: r.name })} </span>{r.note}
        </blockquote>
      )}
      <form action={answerInterestAction} className="grid grid-cols-2 gap-2">
        <input type="hidden" name="id" value={r.id} />
        <SubmitButton name="answer" value="accept" className="btn btn-primary"><Heart size={17} aria-hidden="true" />{t("common.accept")}</SubmitButton>
        <ConfirmButton name="answer" value="decline" confirm={t("common.declineSure")} pending={t("common.sending")}>{t("common.decline")}</ConfirmButton>
      </form>
      <Link href={`/p/${r.other_id}`} className="text-sm justify-self-start">{t("rc.see", { name: r.name })}</Link>
    </li>
  );
}

export default async function MePage({ searchParams }: { searchParams: Promise<{ paid?: string; blocked?: string; reset?: string; registered?: string; callback?: string; reported?: string; fixed?: string }> }) {
  const [{ paid, blocked, reset, registered, callback, reported, fixed }, v] = await Promise.all([searchParams, requireViewer()]);
  const [p, ints, away, awaySent, prefs, birth, mail] = await Promise.all([getMyProfile(v.id), myInterests(v.id), awayPeople(v.id, "match"), awayPeople(v.id, "sent"), getPrefs(v.id), myBirth(v.id), getEmailPrefs(v.id)]);
  const callbackAt = v.isMember && v.plan === "setu_sathi" ? await myOpenCallback(v.id) : null;
  const phones = await visiblePhones(v.id, [...ints.matches.map((m) => m.other_id), ...away.map((m) => m.id)]);
  // Nothing chosen yet: start with ages around their own, so there are people to look at on the first visit.
  const start = !prefs && p ? ageWindow(p) : null;
  const wants = prefs ?? (start && { age_min: start.a, age_max: start.b, religions: [], states: [], marital: [] });
  const [suggested, saved, extraPaths, viewers, viewCount] = await Promise.all([wants ? suggestions(v, wants) : [], savedIds(v.id), myExtraPaths(v.id), v.isMember ? myViewers(v.id) : [], myViewCount(v.id)]);
  // Members with birth details see the Guna Milan score on each suggestion too.
  const gunas = v.isMember && birth?.place ? await gunaScores(v.id, suggested.map((c) => c.id)) : new Map<string, number>();
  // Few suggestions: find the one loosened choice that adds the most people, and offer it as one tap.
  let loosen: { kind: (typeof WIDEN_KINDS)[number]; more: number; a: number; b: number } | null = null;
  if (prefs && suggested.length < 3) {
    const kinds = WIDEN_KINDS.filter((k) => canWiden(prefs, k));
    const [base, ...counts] = await Promise.all([countForPrefs(v, prefs), ...kinds.map((k) => countForPrefs(v, widen(prefs, k)))]);
    for (const [i, kind] of kinds.entries()) {
      const more = counts[i]! - base!;
      if (more > 0 && (!loosen || more > loosen.more)) { const w = widen(prefs, kind); loosen = { kind, more, a: w.age_min, b: w.age_max }; }
    }
  }
  // Nothing sent yet: offer the people already on the shortlist, one tap each.
  const toAsk = v.isMember && ints.sent.length === 0
    ? (await myShortlist(v.id)).filter((c) => !c.rel).slice(0, 3) : [];
  const [t, lang]: [T, string] = [await getT(), await getLang()];
  if (!p) {
    return (
      <div className="container-narrow py-12">
        <p className="notice notice-warn">{t("me.noProfileA")} <Link href="/contact">{t("me.noProfileB")}</Link> {t("me.noProfileC")}</p>
      </div>
    );
  }
  const missing = missingFields(p);
  const kundali = usesKundali(p.religion, !!birth?.place);
  const reply = p.status === "draft" ? await myReviewReply(v.id) : null;
  const TOTAL_FIELDS = 9;
  // Name, gender, date of birth and phone came with sign-up: they count, so a new profile starts above zero.
  const BASICS = 4;
  // The nudges below count too, so "100%" never stands next to a list of things still to do.
  const promptCount = p.prompts?.length ?? 0;
  const extras = [promptCount / 3, extraPaths.length ? 1 : 0, p.father_work || p.mother_work || p.brothers != null || p.sisters != null ? 1 : 0, p.smokes || p.drinks || p.moves ? 1 : 0];
  const percent = Math.round(((BASICS + TOTAL_FIELDS - missing.length + extras.reduce((a, b) => a + b, 0)) / (BASICS + TOTAL_FIELDS + extras.length)) * 100);

  // Nudges once the basics are done: things that make people stop and read.
  const tips: { href: string; icon: typeof Camera; text: string }[] = p.status === "draft" && missing.length ? [] : [
    ...(!p.photo_path ? [{ href: "/me/edit#photo-h", icon: Camera, text: t("tip.photo") }] : []),
    ...(promptCount === 0 ? [{ href: "/me/edit#prompts-h", icon: MessageSquareQuote, text: t("tip.prompt") }]
      : promptCount < 3 ? [{ href: "/me/edit#prompts-h", icon: MessageSquareQuote, text: t("tip.morePrompts") }] : []),
    ...(p.photo_path && extraPaths.length === 0 ? [{ href: "/me/edit#more-h", icon: Camera, text: t("tip.photos") }] : []),
    ...(!p.father_work && !p.mother_work && p.brothers == null && p.sisters == null ? [{ href: "/me/edit#fatherWork", icon: UsersRound, text: t("tip.family") }] : []),
    ...(!p.smokes && !p.drinks && !p.moves ? [{ href: "/me/edit#habits", icon: MessageSquareQuote, text: t("tip.habits") }] : []),
  ];

  // Going live: the one-time registration fee first, then "send for review".
  const review = v.isRegistered
    ? <form action={submitForReviewAction}><SubmitButton pending={t("common.sending")}>{t("me.send")}</SubmitButton></form>
    : <Link href="/membership#registration" className="btn btn-primary btn-wrap">{t("me.regNeeded", { price: rupees(pricePaise("registration")) })}</Link>;

  const status = {
    draft: reply ? { badge: "badge-warn", text: t("me.st.back"), body: "" } : missing.length
      ? { badge: "badge-muted", text: t("me.st.draft"), body: t(missing.length === 1 ? "me.st.draftOne" : "me.st.draftLeft", { n: missing.length, field: listText(t, missing) }) }
      : { badge: "badge-warn", text: t("me.st.ready"), body: t("me.st.readyBody") },
    pending_review: { badge: "badge-warn", text: t("me.st.pending"), body: t("me.st.pendingBody") },
    approved: { badge: "badge-ok", text: t("me.st.approved"), body: "" },
    hidden: { badge: "badge-muted", text: t("me.st.hidden"), body: t("me.st.hiddenBody") },
  }[p.status];

  const receivedHint: { body: string; action: React.ReactNode } =
    p.status === "draft" ? { body: t("empty.receivedDraft"), action: <Link href="/me/start" className="btn btn-secondary">{t("empty.finish")}</Link> }
    : p.status === "pending_review" ? { body: t("empty.receivedPending"), action: null }
    : p.status === "hidden" ? { body: t("empty.receivedHidden"), action: null }
    : !p.photo_path ? { body: t("empty.receivedPhoto"), action: <Link href="/me/edit#photo-h" className="btn btn-secondary">{t("empty.addPhoto")}</Link> }
    : { body: t("empty.receivedWait"), action: v.isMember ? <Link href="/browse" className="btn btn-quiet">{t("common.browse")}</Link> : null };

  const receivedSection = (
          <section className="card p-4 sm:p-6 grid gap-1 relative" aria-labelledby="received-h">
            <h2 id="received-h" className="sr-only top-0 scroll-mt-40">{t("me.received")}</h2>
            {ints.received.length === 0 ? (
              <EmptyState art="letter" title={t("empty.receivedTitle")} actions={receivedHint.action}>
                {receivedHint.body}
              </EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {ints.received.map((r) => <Received key={r.id} r={r} mine={p} />)}
              </ul>
            )}
          </section>
  );

  // New here (profile not live yet, nothing sent or received): one checklist instead of a wall of empty boxes.
  // A plan that ends within a week, or has ended: one line and one tap to renew.
  const until = v.plan && v.planUntil ? new Date(v.planUntil) : null;
  const daysLeft = v.plan && v.planUntil ? daysUntil(v.planUntil) : null;
  const untilText = until?.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const planLabel = v.plan ? t(`pl.${v.plan}` as Parameters<typeof t>[0]) : "";
  const planNotice = daysLeft === null ? null
    : v.isMember && daysLeft <= 7 ? (
      <p className="notice notice-warn flex flex-wrap items-center gap-x-3 gap-y-1" role="status">
        {t(daysLeft <= 0 ? "me.planEndsToday" : daysLeft === 1 ? "me.planEnds1" : "me.planEnds", { plan: planLabel, n: daysLeft, date: untilText ?? "" })}
        <Link href={`/membership?pick=${v.plan}`} className="font-bold">{t("me.renew")}</Link>
      </p>)
    : !v.isMember && daysLeft <= 0 ? (
      <p className="notice notice-info flex flex-wrap items-center gap-x-3 gap-y-1" role="status">
        {t("me.planEnded", { plan: planLabel, date: untilText ?? "" })}
        <Link href={`/membership?pick=${v.plan}`} className="font-bold">{t("me.renew")}</Link>
      </p>)
    : null;

  const fresh = (p.status === "draft" || p.status === "pending_review")
    && ints.matches.length + away.length === 0 && ints.received.length === 0 && ints.sent.length === 0;
  type Step = { title: string; body: string; done: boolean; action?: React.ReactNode };
  const steps: Step[] = [
    {
      title: t("nx.profile"),
      done: p.status !== "draft",
      body: p.status !== "draft" ? t("nx.profileDone") : reply ? t("rv.body") : missing.length ? t("nx.profileLeft", { n: TOTAL_FIELDS - missing.length, total: TOTAL_FIELDS }) : t("me.st.readyBody"),
      // Sent back: the card at the top has the buttons.
      action: p.status === "draft" && !(reply && !missing.length) ? (missing.length
        ? <Link href="/me/start" className="btn btn-primary btn-wrap">{t("me.completeCta")}</Link>
        : review) : undefined,
    },
    {
      title: t("nx.reg", { price: rupees(pricePaise("registration")) }),
      done: v.isRegistered,
      body: v.isRegistered ? t("nx.regDone") : t("nx.regBody"),
      action: v.isRegistered || (p.status === "draft" && !missing.length) ? undefined
        : <Link href="/membership#registration" className="btn btn-secondary btn-sm btn-wrap">{t("nx.regCta")}</Link>,
    },
    {
      title: t("nx.prefs"),
      done: !!prefs,
      body: prefs ? t("nx.prefsDone") : t("me.prefsIntro"),
      action: prefs ? undefined : <Link href="/me/preferences" className="btn btn-secondary btn-sm btn-wrap">{t("me.prefsCta")}</Link>,
    },
    // Only for families who match kundalis; anyone else finds the page from Account if they want it.
    ...(kundali ? [{
      title: t("nx.kundali"),
      done: !!birth?.place,
      body: birth?.place ? t("nx.kundaliDone") : t("nx.kundaliBody"),
      action: birth?.place ? undefined : <Link href="/me/kundali" className="btn btn-secondary btn-sm btn-wrap">{t("nx.kundaliCta")}</Link>,
    }] : []),
    {
      title: t("nx.check"),
      done: false,
      body: p.status === "pending_review" ? t("empty.receivedPending") : t("nx.checkLater"),
    },
    {
      title: t("nx.meet"),
      done: false,
      body: v.isMember ? t("nx.meetMember") : t("empty.sentNonMember"),
    },
  ];
  const current = steps.findIndex((x) => !x.done);
  const nextSteps = (
          <section className="card p-6 grid gap-5" aria-labelledby="next-h">
            <div className="grid gap-1">
              <h2 id="next-h" className="text-[1.4rem] font-semibold flex items-center gap-2.5">{t("nx.title")}</h2>
              <p className="text-sm text-muted">{t("nx.count", { n: steps.filter((x) => x.done).length, total: steps.length })}</p>
            </div>
            <ol className="grid">
              {steps.map((x, i) => (
                <li key={x.title} className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0
                  not-last:before:absolute not-last:before:left-4 not-last:before:top-9 not-last:before:bottom-1.5 not-last:before:w-0.5 not-last:before:-translate-x-1/2 not-last:before:rounded-full not-last:before:bg-line">
                  {x.done ? (
                    <span className="grid place-items-center size-8 rounded-full bg-ok text-white"><Check size={17} strokeWidth={3} aria-hidden="true" /><span className="sr-only">{t("nx.done")}</span></span>
                  ) : (
                    <span className={`grid place-items-center size-8 rounded-full text-sm font-bold ${i === current ? "bg-action text-white ring-4 ring-rose-soft" : "bg-sunken text-muted"}`} aria-hidden="true">{i + 1}</span>
                  )}
                  <div className="grid gap-1 content-start pt-1">
                    <h3 className={`font-bold ${x.done ? "text-muted line-through decoration-line-strong" : ""}`}>{x.title}</h3>
                    <p className="text-sm text-muted">{x.body}</p>
                    {x.action && !x.done && <div className="pt-2">{x.action}</div>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
  );

  const matchesSection = (
<section className="card p-4 sm:p-6 grid gap-1 relative" aria-labelledby="matches-h">
            <h2 id="matches-h" className="sr-only top-0 scroll-mt-40">{t("me.matches")}</h2>
            {ints.matches.length + away.length === 0 ? (
              <EmptyState art="match" title={t("empty.matchesTitle")}
                actions={ints.received.length > 0
                  ? <a href="#received-h" className="btn btn-secondary btn-wrap">{ints.received.length === 1 ? t("empty.answerOne") : t("empty.answerN", { n: ints.received.length })}</a>
                  : null}>
                {t("me.matchesNone")}
              </EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {ints.matches.map((r) => {
                  const phone = phones.get(r.other_id);
                  return (
                    <Person key={r.id} r={r} under={<RishtaNext id={r.other_id} next={t("rs.next", { step: "{step}" })} all={t("rs.allShort")} steps={[t("rs.s1"), t("rs.s2"), t("rs.s3"), t("rs.s4"), t("rs.s5")]} />}>
                      {phone ? (
                        // Matched members: reach them from here (the number is theirs to see, by RLS).
                        <div className="flex gap-2 w-full pl-16 max-[380px]:pl-0 sm:w-auto sm:pl-0 sm:ml-auto [&>a:last-child]:flex-1 sm:[&>a:last-child]:flex-none">
                          <a href={`tel:${phone}`} className="btn btn-secondary px-3" aria-label={t("mt.call", { name: r.name })}><Phone size={18} aria-hidden="true" /></a>
                          <a href={whatsappLink(phone, t("wa.hello", { name: r.name }))} target="_blank" rel="noopener noreferrer"
                            className="btn btn-secondary" aria-label={t("wa.label", { name: r.name })}>
                            <MessageCircle size={17} aria-hidden="true" />WhatsApp
                          </a>
                        </div>
                      ) : (
                        <Link href={`/p/${r.other_id}`} className="btn btn-secondary">{t("me.seeNumber")}</Link>
                      )}
                    </Person>
                  );
                })}
                {/* A match whose profile is closed or being read again stays in the list, with the reason. */}
                {away.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 py-3.5">
                    <Avatar id={m.id} name={m.name} showPhoto={false} size={52} alt="" />
                    <div className="grid min-w-0 flex-1 basis-40">
                      <Link href={`/p/${m.id}`} className="font-bold text-ink no-underline hover:underline [overflow-wrap:anywhere]">{m.name}</Link>
                      <span className="text-sm text-muted">{t(m.updating ? "aw.updating" : "aw.closed")}</span>
                    </div>
                    {phones.get(m.id) && <a href={`tel:${phones.get(m.id)}`} className="btn btn-secondary px-3" aria-label={t("mt.call", { name: m.name })}><Phone size={18} aria-hidden="true" /></a>}
                  </li>
                ))}
              </ul>
            )}
            {ints.matches.length + away.length > 0 && (
              <p className="text-sm text-muted flex gap-1.5 items-start pt-2">
                <Shield size={16} aria-hidden="true" className="shrink-0 mt-0.5 text-ok" />
                <span>{t("sf.line")} <Link href="/safety" className="font-semibold">{t("sf.link")}</Link></span>
              </p>
            )}
          </section>
  );

  const sentSection = (
<section className="card p-4 sm:p-6 grid gap-1 relative" aria-labelledby="sent-h">
            <h2 id="sent-h" className="sr-only top-0 scroll-mt-40">{t("me.sent")}</h2>
            {ints.sent.length === 0 ? (<>
              <EmptyState art="sent" title={t("empty.sentTitle")}
                actions={v.isMember
                  ? <Link href="/browse" className="btn btn-secondary">{t("common.browse")}</Link>
                  : <Link href="/membership" className="btn btn-secondary">{t("me.become")}</Link>}>
                {v.isMember ? t("empty.sentMember") : t("empty.sentNonMember")}
              </EmptyState>
              {toAsk.length > 0 && (
                <div className="grid gap-2 border-t border-line pt-3 mt-2">
                  <p className="text-sm font-semibold">{t("me.fromShortlist")}</p>
                  <ul className="grid gap-2">
                    {toAsk.map((c) => (
                      <li key={c.id} className="flex items-center gap-3">
                        <Link href={`/p/${c.id}`} className="flex items-center gap-3 min-w-0 flex-1 no-underline text-ink">
                          <Avatar id={c.id} name={c.name} showPhoto={!!c.photo_shown} size={40} alt="" />
                          <span className="min-w-0 truncate"><span className="font-semibold">{c.name}, {c.age}</span>{c.city && <span className="text-muted"> · {cityText(lang as Lang, c.city)}</span>}</span>
                        </Link>
                        <form action={sendInterestAction}>
                          <input type="hidden" name="to" value={c.id} />
                          <SubmitButton className="btn btn-primary btn-sm" pending={t("common.sending")} label={t("me.askName", { name: c.name })}>
                            <Send size={14} aria-hidden="true" />{t("p.sendInterest")}
                          </SubmitButton>
                        </form>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>) : (
              <ul className="divide-y divide-line">
                {ints.sent.map((r) => (
                  <Person key={r.id} r={r} when under={r.status === "pending" && daysSince(r.created_at) >= 7 ? <span className="text-sm text-muted">{t("ev.stale")}</span> : undefined}>
                    {r.status === "pending" ? (
                      <form action={withdrawInterestAction} className="flex items-center gap-2 w-full pl-16 max-[380px]:pl-0 sm:w-auto sm:pl-0 sm:ml-auto">
                        <input type="hidden" name="id" value={r.id} />
                        <span className="badge badge-warn">{t("me.waiting")}</span>
                        <SubmitButton className="btn btn-quiet" pending="…">{t("me.withdraw")}</SubmitButton>
                      </form>
                    ) : (
                      <span className="badge badge-muted">{t("me.declined")}</span>
                    )}
                  </Person>
                ))}
              </ul>
            )}
            <AwayNote people={awaySent} t={t} />
          </section>
  );

  // Plan help and account links. Phones: after the people. Computers: right under "Your profile", in its column.
  const side = (
    <div className="grid gap-4">
          {/* Setu Sathi: the plan comes with a person from our team, one tap away. */}
          {v.isMember && v.plan === "setu_sathi" && (
            <div className="card p-5 grid gap-3 bg-marigold-soft/60 !border-gold/60">
              <h2 className="font-sans tracking-normal font-bold flex items-center gap-2"><HeartHandshake size={18} className="text-saffron-ink" aria-hidden="true" />{t("ss.title")}</h2>
              <p className="text-muted">{t("ss.body")}</p>
              <div className="flex flex-wrap gap-2">
                <a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="btn btn-secondary btn-sm"><Phone size={16} aria-hidden="true" />{t("ss.call")}</a>
                <a href={`https://wa.me/${BUSINESS.phone.replace(/\D/g, "")}?text=${encodeURIComponent(t("ss.wa", { name: p.full_name.trim().split(/\s+/)[0] ?? "" }))}`}
                  className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" />{t("ss.whatsapp")}</a>
              </div>
              {/* Busy at work in office hours? One tap and the team calls the family back. */}
              {callbackAt ? (
                <p className="text-sm font-semibold text-ok flex items-center gap-1.5" role={callback ? "status" : undefined}>
                  <Check size={16} aria-hidden="true" />{t("ss.cbAsked", { when: ago(t, callbackAt) })}
                </p>
              ) : (
                <form action={requestCallbackAction}>
                  <button className="btn btn-secondary btn-sm min-h-11 w-full"><Phone size={16} aria-hidden="true" />{t("ss.cbAsk")}</button>
                </form>
              )}
            </div>
          )}
          {!v.isMember && (
            <div className="card p-5 grid gap-3 bg-blush !border-rose/30">
              <h2 className="font-sans tracking-normal font-bold">{t("me.membership")}</h2>
              <p className="text-muted">{t("me.memberPitch", { price: rupees(pricePaise("silver")) })}</p>
              <Link href="/membership" className="btn btn-primary">{t("me.become")}</Link>
            </div>
          )}
          {/* The one menu of this page. Saved and Browse live in the tab bar and Activity behind the bell, so they are not repeated. */}
          <nav className="card p-2 grid" aria-labelledby="menu-h">
            <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-1.5">
              <h2 id="menu-h" className="text-lg">{t("me.accountBox")}</h2>
              {v.isMember && (
                <span className="badge badge-ok" title={p.member_since ? t("me.since", { date: new Date(p.member_since).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) }) : undefined}>
                  {v.plan ? t(`pl.${v.plan}`) : t("me.member")}
                </span>
              )}
            </div>
            {[
              ...(kundali ? [{ href: "/me/kundali", label: t("kd.title"), Icon: Sparkles }] : []),
              { href: "/me/biodata", label: t("bio.title"), Icon: FileText },
              { href: "/me/preferences", label: t("pr.title"), Icon: SlidersHorizontal },
              { href: "/membership", label: t("me.plans"), Icon: Crown },
              { href: "/me/account", label: t("me.account"), Icon: UserCog },
              { href: "/safety", label: t("me.safety"), Icon: Shield },
            ].map(({ href, label, Icon }) => (
              <Link key={href} href={href} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-ink font-semibold no-underline hover:bg-sunken">
                <Icon size={19} className="text-rose" aria-hidden="true" />{label}<ChevronRight size={16} className="ml-auto text-muted" aria-hidden="true" />
              </Link>
            ))}
          </nav>
    </div>
  );

  return (
    <>
    <div className="container-page pt-4 pb-8 md:pt-6 md:pb-10 grid gap-6 md:gap-8">
      <div className="flex items-center gap-3">
        {/* A parent or relative running the profile is greeted as themselves, with whose profile it is. */}
        {p.managed_by && p.managed_by !== "self" ? (
          <div className="grid">
            <h1 className="text-[2.3rem] leading-none md:text-6xl">{t("me.helloFamily")}</h1>
            <p className="text-muted">{t("me.forName", { name: p.full_name.split(" ")[0]! })}</p>
          </div>
        ) : (
          <h1 className="text-[2.3rem] leading-none md:text-6xl"><span {...nameProps(p.full_name.split(" ")[0]!)}>{t("me.hello", { name: p.full_name.split(" ")[0]! })}</span></h1>
        )}
      </div>
      {registered && v.isRegistered && (
        <p className="notice notice-ok flex items-center gap-4" role="status"><Mark name="checked" className="size-16" eager /><span>{t("me.registered")}{p.status === "draft" && !missing.length && <> {t("me.registeredNext")}</>}</span></p>
      )}
      {planNotice}
      <InstallApp title={t("app.title")} body={t("app.body")} add={t("app.add")} close={t("app.close")} />
      {fixed && p.status === "hidden" && <p className="notice notice-ok" role="status">{t("rf.done")}</p>}
      {paid && v.isMember && (
        <p className="notice notice-ok flex items-center gap-4" role="status">
          <Mark name={v.plan === "setu_sathi" ? "sathi" : v.plan ?? "key"} className="size-20" eager />
          <span>{t("me.paid")}{" "}<Link href="/browse" className="font-semibold">{t("me.startBrowsing")}</Link></span>
        </p>
      )}
      {reset && <p className="notice notice-ok" role="status">{t("rp.done")}</p>}
      {blocked && (
        <p className="notice notice-ok" role="status">
          {reported && <>{t("me.reported")}{" "}</>}{t("me.blockedA")} <Link href="/me/account">{t("me.account")}</Link>.
        </p>
      )}

      {reply && <ReviewReplyCard reply={reply} editedAt={p.updated_at} ready={!missing.length} className="max-w-3xl" />}

      {/* Desktop: the main column flattens into the outer grid so "Your profile" can sit in the right-hand
          column next to the people tabs, instead of leaving that column mostly empty. Phones keep one column. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-flow-row-dense items-start">
        <div className="grid gap-6 lg:contents lg:[&>*]:col-start-1">
          {/* Matches, waiting and sent as three tabs: one list at a time, the one that needs you first. */}
          {!fresh && (
            <MeTabs label={t("me.people")} initial={ints.received.length > 0 ? "received-h" : "matches-h"} tabs={[
              { id: "matches-h", label: t("me.statMatches"), n: ints.matches.length + away.length, panel: matchesSection },
              { id: "received-h", label: t("me.statWaiting"), n: ints.received.length, hot: ints.received.length > 0, panel: receivedSection },
              { id: "sent-h", label: t("me.statSent"), n: ints.sent.length, panel: sentSection },
            ]} />
          )}
          {fresh && nextSteps}

          {/* A reason to look in: who came by this week. Members see the faces, everyone else the number. */}
          {viewCount > 0 && (
            <Link href="/me/activity" className="card flex items-center gap-3 px-4 py-3 no-underline text-ink hover:border-rose transition-colors group/views">
              {viewers.length > 0 ? (
                <span className="flex shrink-0 -space-x-3" aria-hidden="true">
                  {viewers.slice(0, 3).map((c) => <span key={c.id} className="rounded-full ring-2 ring-surface"><Avatar id={c.id} name={c.name} showPhoto={!!c.photo_shown} size={40} alt="" /></span>)}
                </span>
              ) : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-rose-soft text-rose" aria-hidden="true"><Eye size={20} /></span>}
              <span className="min-w-0 flex-1 font-semibold leading-snug">{viewCount === 1 ? t("pvw.count1") : t("pvw.count", { n: viewCount })}</span>
              <ChevronRight size={18} className="shrink-0 text-muted transition-transform group-hover/views:translate-x-0.5" aria-hidden="true" />
            </Link>
          )}

          {(
<section className="grid gap-4 pt-2" aria-labelledby="suggested-h">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="grid">
                <h2 id="suggested-h" className="text-3xl scroll-mt-2">{t("me.suggested")}</h2>
                {/* The order really is worked out again each day (lib/rank.ts), so the day is worth naming. */}
                {suggested.length > 0 && <p className="text-sm text-muted">{new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>}
              </div>
              {prefs && <Link href="/me/preferences" className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface text-ink pl-2.5 pr-3.5 py-1.5 text-sm font-semibold no-underline hover:border-rose hover:text-rose-ink transition-colors">
                <SlidersHorizontal size={15} aria-hidden="true" className="text-rose" />{t("browse.qPrefs")}
              </Link>}
            </div>
            {start && (
              // One tap on an age range saves it and fills this list again; the full form is one link away.
              <div className="grid gap-2">
                <p className="text-muted">{t("me.startAges", { a: start.a, b: start.b })}</p>
                <form action={quickPrefsAction} className="flex flex-wrap items-center gap-2" aria-label={t("me.prefsQuick")}>
                  {QUICK_AGES.map(([a, b]) => (
                    <button key={a} type="submit" name="range" value={`${a}-${b}`} className="chip chip-sm hover:border-rose hover:text-rose-ink">{a}–{b}</button>
                  ))}
                  <Link href="/me/preferences" className="btn btn-quiet btn-sm">{t("me.prefsMore")}</Link>
                </form>
              </div>
            )}
            {suggested.length === 0 ? (
              <EmptyState art="suggest" title={t("empty.suggestTitle")}
                actions={<>
                  <Link href="/me/preferences" className="btn btn-secondary">{t("empty.widen")}</Link>
                  <Link href="/browse" className="btn btn-quiet">{t("empty.browseAll")}</Link>
                </>}>
                {t("empty.suggestBody")}
              </EmptyState>
            ) : (
              <ul id="suggest-list" className={v.isMember ? "snap-row snap-bleed md:grid md:grid-flow-row md:grid-cols-3 md:overflow-visible pb-1 [grid-auto-columns:11.5rem] sm:[grid-auto-columns:13rem]" : "grid gap-3 sm:grid-cols-2"}>
                {suggested.map((c) => <SuggestionCard key={c.id} card={c} isMember={v.isMember} ask={v.isMember} saved={v.seeking ? saved.has(c.id) : undefined} guna={gunas.get(c.id)} />)}
                {loosen && (
                  <li className="snap-start">
                    <form action={widenPrefsAction} className="h-full">
                      <input type="hidden" name="kind" value={loosen.kind} />
                      <button type="submit" className="h-full w-full min-h-56 rounded-[20px] border-2 border-dashed border-rose/40 bg-rose-soft/40 p-5 grid content-center justify-items-center gap-3 text-center text-ink cursor-pointer transition hover:border-rose">
                        <span className="grid place-items-center size-12 rounded-full border border-line-strong bg-surface text-rose" aria-hidden="true"><SlidersHorizontal size={20} /></span>
                        <span className="font-bold">{loosen.kind === "age" ? t("me.widen", { a: loosen.a, b: loosen.b }) : t(loosen.kind === "religion" ? "me.widen_religion" : loosen.kind === "state" ? "me.widen_state" : "me.widen_marital")}</span>
                        <span className="text-sm text-muted">{t("me.widenB", { n: loosen.more })}</span>
                      </button>
                    </form>
                  </li>
                )}
                {suggested.length < 4 && (
                  <li className="snap-start">
                    <Link href="/browse" className="h-full min-h-56 rounded-[20px] border-2 border-dashed border-line-strong bg-sunken/60 p-5 grid content-center justify-items-center gap-3 text-center no-underline text-ink transition hover:border-rose/50">
                      <span className="grid place-items-center size-12 rounded-full border border-line-strong bg-surface text-rose" aria-hidden="true"><ChevronRight size={22} /></span>
                      <span className="font-bold">{t("me.seeAll")}</span>
                      <span className="text-sm text-muted">{t("me.seeAllB")}</span>
                    </Link>
                  </li>
                )}
              </ul>
            )}
            {prefs && p.status === "approved" && !mail.on_people && (
              <Link href="/me/account#email" className="inline-flex w-fit items-center gap-2 min-h-9 text-sm font-semibold no-underline hover:underline"><Mail size={16} aria-hidden="true" />{t("me.weekly")}</Link>
            )}
            {v.seeking && suggested.length > 0 && <GoneSweep viewer={v.id} listId="suggest-list" />}
          </section>
          )}

          {/* People first; your own profile after them on a phone, beside them on a computer. */}
          <div className="grid gap-6 lg:col-start-2! lg:row-start-1 lg:row-span-4">
          <section className="card p-6 grid gap-4 lg:p-5" aria-labelledby="profile-h">
            <div className="flex flex-wrap items-center gap-4">
              <span className="rounded-full p-[3px] shrink-0" style={{ background: `conic-gradient(var(--color-rose) ${percent * 3.6}deg, var(--color-line) 0)` }}>
                <span className="block rounded-full ring-[3px] ring-surface">
                  <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={68} version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
                </span>
              </span>
              <div className="grid gap-1 flex-1 min-w-[8rem]">
                <h2 id="profile-h" className="font-sans tracking-normal font-bold text-lg">{t("me.yourProfile")}</h2>
                <div className="flex flex-wrap gap-2 items-center">
                  <span className={`badge ${status.badge}`}>{status.text}</span>
                  <span className="text-sm text-muted">{t("me.completePct", { n: percent })}</span>
                </div>
                <p className="text-sm text-muted">{t("ref.yours")}: <span className="font-semibold text-ink tracking-wide">{refText(p.ref)}</span></p>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full sm:max-lg:flex sm:max-lg:w-auto [&>a]:px-2 sm:max-lg:[&>a]:px-4 lg:[&>a]:gap-1.5 lg:[&>a]:text-sm [&_svg]:shrink-0">
                <Link href="/me/edit" className="btn btn-secondary"><Pencil size={16} aria-hidden="true" />{t("me.edit")}</Link>
                <Link href={`/p/${p.id}`} className="btn btn-secondary"><Eye size={17} aria-hidden="true" />{t("me.view")}</Link>
              </div>
            </div>
            {status.body && <p className="text-muted">{status.body}</p>}
            {tips.length > 0 && (
              <div className="rounded-2xl bg-blush p-4 grid gap-2">
                <p className="text-sm font-bold flex items-center gap-1.5"><Wand2 size={15} className="text-rose" aria-hidden="true" />{t("tip.title")}</p>
                <ul className="grid gap-1.5">
                  {tips.map((x) => (
                    <li key={x.href + x.text}>
                      <Link href={x.href} className="group flex items-center gap-2.5 rounded-xl bg-surface px-3 py-2.5 no-underline text-ink font-semibold text-sm shadow-card hover:text-rose-ink">
                        <x.icon size={16} className="text-rose shrink-0" aria-hidden="true" />
                        <span className="flex-1">{x.text}</span>
                        <ChevronRight size={16} className="text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {p.status === "draft" && !fresh && (
              <div className="grid gap-1">
                <div className="flex justify-between text-sm"><span>{t("me.complete")}</span><span className="font-semibold">{percent}%</span></div>
                <div className="h-2 rounded-full bg-sunken overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={t("me.complete")}>
                  <div className="h-full bg-rose rounded-full" style={{ width: `${percent}%` }} />
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {p.status === "draft" && missing.length === 0 && !fresh && !reply && (
                review
              )}
              {p.status === "draft" && missing.length > 0 && !fresh && (
                <Link href="/me/start" className="btn btn-primary">{t("me.completeCta")}</Link>
              )}
              {(p.status === "approved" || p.status === "pending_review") && (
                <form action={hideProfileAction}><SubmitButton className="btn btn-quiet btn-sm -ml-3 text-muted" pending={t("me.hiding")}><EyeOff size={15} aria-hidden="true" />{t("me.hide")}</SubmitButton></form>
              )}
              {p.status === "hidden" && (
                <form action={unhideProfileAction}><SubmitButton pending={t("common.sending")}>{t("me.show")}</SubmitButton></form>
              )}
            </div>
          </section>
          <div className="max-lg:hidden">{side}</div>
          </div>

          <RecentlyViewed viewer={v.id} photos={v.isMember} s={pick(lang as Lang, RECENT_KEYS)} />
        </div>

        <aside id="sathi-h" className="scroll-mt-24 lg:hidden">{side}</aside>
      </div>
    </div>
    </>
  );
}
