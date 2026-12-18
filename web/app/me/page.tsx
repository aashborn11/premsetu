import type { Metadata } from "next";
import Link from "next/link";
import { getMyProfile, getPrefs, missingFields, myExtraPaths, myInterests, savedIds, suggestions, visiblePhones, type InterestRow } from "@/lib/data";
import { whatsappLink } from "@/lib/fields";
import { SuggestionCard } from "@/components/suggestion-card";
import { requireViewer } from "@/lib/session";
import {
  answerInterestAction, hideProfileAction, submitForReviewAction, unhideProfileAction, withdrawInterestAction,
} from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState } from "@/components/empty-state";
import { Bookmark, Camera, Check, Eye, EyeOff, ListChecks, Pencil, Heart, ChevronRight, MessageCircle, MessageSquareQuote, Phone, Wand2, HeartHandshake, Inbox, Send, Shield, SlidersHorizontal, Sparkles, UserCog } from "lucide-react";
import { getLang, getT } from "@/lib/i18n";
import { listText, relLabel, type T } from "@/lib/i18n-dict";
import { inCommon, type CommonFacts } from "@/lib/common";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.title"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

async function Person({ r, children, when }: { r: InterestRow; children?: React.ReactNode; when?: boolean }) {
  const t = await getT();
  return (
    <li className="flex flex-wrap items-center gap-3 py-3.5">
      <Avatar id={r.other_id} name={r.name} showPhoto={r.photo_shown} size={52} alt={t("sc.photoOf", { name: r.name })} />
      {/* At least ~10rem for the name: on narrow phones the status and buttons wrap below instead of squeezing it. */}
      <div className="grid min-w-0 flex-1 basis-40">
        <Link href={`/p/${r.other_id}`} className="font-bold text-ink no-underline hover:underline">{r.name}, {r.age}</Link>
        {(r.city || when) && <span className="text-sm text-muted">{[r.city, when ? ago(t, r.created_at) : null].filter(Boolean).join(" · ")}</span>}
        {r.note && <blockquote className="quote mt-1">{r.note}</blockquote>}
      </div>
      {children}
    </li>
  );
}

/** How long ago, in plain words: "5 hours ago", "2 days ago". */
function ago(t: T, iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return t("ago.now");
  const h = Math.round(mins / 60);
  if (h < 24) return h === 1 ? t("ago.hour") : t("ago.hours", { n: h });
  const d = Math.round(h / 24);
  return d === 1 ? t("ago.day") : t("ago.days", { n: d });
}

/** Someone who sent you interest: photo-first, their note as a speech bubble, two big answers (like Hinge's Likes). */
async function Received({ r, mine }: { r: InterestRow; mine: CommonFacts }) {
  const t = await getT();
  // Only public-card facts on both sides, so nothing here is new to the viewer.
  const shared = inCommon(mine, { city: r.city, state: r.state, religion: r.religion, mother_tongue: null, diet: null, family_type: null });
  return (
    <li className="py-4 grid gap-3">
      <div className="flex items-center gap-3">
        <Link href={`/p/${r.other_id}`} className="shrink-0 rounded-[18px] no-underline" tabIndex={-1} aria-hidden="true">
          <Avatar id={r.other_id} name={r.name} showPhoto={r.photo_shown} size={68} rounded="card" alt="" />
        </Link>
        <div className="grid min-w-0">
          <Link href={`/p/${r.other_id}`} className="font-bold text-lg text-ink no-underline hover:underline">{r.name}, {r.age}</Link>
          <span className="text-sm text-muted">{[r.city, ago(t, r.created_at)].filter(Boolean).join(" · ")}</span>
          {(r.religion || r.profession) && (
            <span className="text-sm text-muted">{[r.religion ? relLabel(t, r.religion) ?? r.religion : null, r.profession].filter(Boolean).join(" · ")}</span>
          )}
        </div>
      </div>
      {shared.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("cm.title")}>
          {shared.map((c) => (
            <li key={c.kind} className="inline-flex items-center gap-1.5 rounded-full bg-rose-soft text-rose-ink px-2.5 py-1 text-xs font-semibold">
              <Sparkles size={12} aria-hidden="true" />
              {c.kind === "place" ? t("cm.place", { x: c.value }) : relLabel(t, c.value) ?? c.value}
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

export default async function MePage({ searchParams }: { searchParams: Promise<{ paid?: string; blocked?: string; reset?: string }> }) {
  const [{ paid, blocked, reset }, v] = await Promise.all([searchParams, requireViewer()]);
  const [p, ints, prefs] = await Promise.all([getMyProfile(v.id), myInterests(v.id), getPrefs(v.id)]);
  const phones = await visiblePhones(v.id, ints.matches.map((m) => m.other_id));
  const [suggested, saved, extraPaths] = await Promise.all([prefs ? suggestions(v, prefs) : [], savedIds(v.id), myExtraPaths(v.id)]);
  const [t, lang]: [T, string] = [await getT(), await getLang()];
  if (!p) {
    return (
      <div className="container-narrow py-12">
        <p className="notice notice-warn">{t("me.noProfileA")} <Link href="/contact">{t("me.noProfileB")}</Link> {t("me.noProfileC")}</p>
      </div>
    );
  }
  const missing = missingFields(p);
  const TOTAL_FIELDS = 9;
  const percent = Math.round(((TOTAL_FIELDS - missing.length) / TOTAL_FIELDS) * 100);

  // Nudges once the basics are done: things that make people stop and read.
  const promptCount = p.prompts?.length ?? 0;
  const tips: { href: string; icon: typeof Camera; text: string }[] = p.status === "draft" && missing.length ? [] : [
    ...(!p.photo_path ? [{ href: "/me/edit#photo-h", icon: Camera, text: t("tip.photo") }] : []),
    ...(promptCount === 0 ? [{ href: "/me/edit#prompts-h", icon: MessageSquareQuote, text: t("tip.prompt") }]
      : promptCount < 3 ? [{ href: "/me/edit#prompts-h", icon: MessageSquareQuote, text: t("tip.morePrompts") }] : []),
    ...(p.photo_path && extraPaths.length === 0 ? [{ href: "/me/edit#more-h", icon: Camera, text: t("tip.photos") }] : []),
  ];

  const status = {
    draft: missing.length
      ? { badge: "badge-muted", text: t("me.st.draft"), body: t("me.st.draftBody", { fields: listText(t, missing) }) }
      : { badge: "badge-warn", text: t("me.st.ready"), body: t("me.st.readyBody") },
    pending_review: { badge: "badge-warn", text: t("me.st.pending"), body: t("me.st.pendingBody") },
    approved: { badge: "badge-ok", text: t("me.st.approved"), body: t("me.st.approvedBody") },
    hidden: { badge: "badge-muted", text: t("me.st.hidden"), body: t("me.st.hiddenBody") },
  }[p.status];

  const receivedHint: { body: string; action: React.ReactNode } =
    p.status === "draft" ? { body: t("empty.receivedDraft"), action: <Link href="/me/edit" className="btn btn-secondary">{t("empty.finish")}</Link> }
    : p.status === "pending_review" ? { body: t("empty.receivedPending"), action: null }
    : p.status === "hidden" ? { body: t("empty.receivedHidden"), action: null }
    : !p.photo_path ? { body: t("empty.receivedPhoto"), action: <Link href="/me/edit#photo-h" className="btn btn-secondary">{t("empty.addPhoto")}</Link> }
    : { body: t("empty.receivedWait"), action: v.isMember ? <Link href="/browse" className="btn btn-quiet">{t("common.browse")}</Link> : null };

  const receivedSection = (
          <section className={`card p-6 grid gap-1 ${ints.received.length ? "!border-rose/40 ring-4 ring-rose-soft" : ""}`} aria-labelledby="received-h">
            <h2 id="received-h" className="font-sans tracking-normal font-bold text-lg flex items-center gap-2.5 scroll-mt-2"><span className="icon-tile size-9 rounded-xl"><Inbox size={17} aria-hidden="true" /></span>{t("me.received")}</h2>
            {ints.received.length === 0 ? (
              <EmptyState icon={Inbox} title={t("empty.receivedTitle")} actions={receivedHint.action}>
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
  const fresh = (p.status === "draft" || p.status === "pending_review")
    && ints.matches.length === 0 && ints.received.length === 0 && ints.sent.length === 0;
  type Step = { title: string; body: string; done: boolean; action?: React.ReactNode };
  const steps: Step[] = [
    {
      title: t("nx.profile"),
      done: p.status !== "draft",
      body: p.status !== "draft" ? t("nx.profileDone") : missing.length ? t("nx.profileLeft", { n: TOTAL_FIELDS - missing.length, total: TOTAL_FIELDS }) : t("me.st.readyBody"),
      action: p.status === "draft" ? (missing.length
        ? <Link href="/me/edit" className="btn btn-primary btn-wrap">{t("me.completeCta")}</Link>
        : <form action={submitForReviewAction}><SubmitButton pending={t("common.sending")}>{t("me.send")}</SubmitButton></form>) : undefined,
    },
    {
      title: t("nx.prefs"),
      done: !!prefs,
      body: prefs ? t("nx.prefsDone") : t("me.prefsIntro"),
      action: prefs ? undefined : <Link href="/me/preferences" className="btn btn-secondary btn-sm btn-wrap">{t("me.prefsCta")}</Link>,
    },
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
              <h2 id="next-h" className="font-sans tracking-normal font-bold text-lg flex items-center gap-2.5"><span className="icon-tile size-9 rounded-xl"><ListChecks size={17} aria-hidden="true" /></span>{t("nx.title")}</h2>
              <p className="text-sm text-muted">{t("nx.count", { n: steps.filter((x) => x.done).length, total: steps.length })}</p>
            </div>
            <ol className="grid">
              {steps.map((x, i) => (
                <li key={x.title} className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 pb-6 last:pb-0
                  not-last:before:absolute not-last:before:left-4 not-last:before:top-9 not-last:before:bottom-1.5 not-last:before:w-0.5 not-last:before:-translate-x-1/2 not-last:before:rounded-full not-last:before:bg-line">
                  {x.done ? (
                    <span className="grid place-items-center size-8 rounded-full bg-ok text-white"><Check size={17} strokeWidth={3} aria-hidden="true" /><span className="sr-only">{t("nx.done")}</span></span>
                  ) : (
                    <span className={`grid place-items-center size-8 rounded-full text-sm font-bold ${i === current ? "bg-rose text-white ring-4 ring-rose-soft" : "bg-sunken text-muted"}`} aria-hidden="true">{i + 1}</span>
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

  return (
    <div className="container-page py-8 md:py-10 grid gap-6 md:gap-8">
      <div className="grid gap-5">
        <div className="grid gap-1">
          <h1 className="text-4xl md:text-5xl font-semibold">{t("me.hello", { name: p.full_name.split(" ")[0]! })}</h1>
          <p className="text-muted text-lg">{t("me.today")}</p>
        </div>
        {!fresh && <ul className="grid grid-cols-3 gap-3 max-w-2xl">
          {[
            { n: ints.matches.length, label: t("me.statMatches"), href: "#matches-h", hot: false },
            { n: ints.received.length, label: t("me.statWaiting"), href: "#received-h", hot: ints.received.length > 0 },
            { n: ints.sent.length, label: t("me.statSent"), href: "#sent-h", hot: false },
          ].map((s) => (
            <li key={s.href}>
              <a href={s.href} className={`card card-hover grid gap-0.5 p-3 sm:p-4 no-underline h-full ${s.hot ? "!border-rose bg-rose-soft" : ""}`}>
                <span className={`font-display text-3xl font-semibold ${s.hot ? "text-rose" : "text-ink"}`}>{s.n}</span>
                <span className="text-xs sm:text-sm font-semibold text-muted leading-snug">{s.label}</span>
              </a>
            </li>
          ))}
        </ul>}
      </div>
      {paid && p.is_member && (
        <p className="notice notice-ok" role="status">
          {t("me.paid")}{" "}
          <Link href="/browse" className="font-semibold">{t("me.startBrowsing")}</Link>
        </p>
      )}
      {reset && <p className="notice notice-ok" role="status">{t("rp.done")}</p>}
      {blocked && (
        <p className="notice notice-ok" role="status">
          {t("me.blockedA")} <Link href="/me/account">{t("me.account")}</Link>.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
        <div className="grid gap-6">
          {/* Someone is waiting for an answer: that comes first, above your own profile. */}
          {ints.received.length > 0 && receivedSection}
          <section className="card p-6 grid gap-4" aria-labelledby="profile-h">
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
              </div>
              <div className="flex gap-2 w-full sm:w-auto [&>a]:flex-1 sm:[&>a]:flex-none">
                <Link href="/me/edit" className="btn btn-secondary"><Pencil size={16} aria-hidden="true" />{t("me.edit")}</Link>
                <Link href={`/p/${p.id}`} className="btn btn-secondary"><Eye size={17} aria-hidden="true" />{t("me.view")}</Link>
              </div>
            </div>
            <p className="text-muted">{status.body}</p>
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
              {p.status === "draft" && missing.length === 0 && !fresh && (
                <form action={submitForReviewAction}><SubmitButton pending={t("common.sending")}>{t("me.send")}</SubmitButton></form>
              )}
              {p.status === "draft" && missing.length > 0 && !fresh && (
                <Link href="/me/edit" className="btn btn-primary">{t("me.completeCta")}</Link>
              )}
              {(p.status === "approved" || p.status === "pending_review") && (
                <form action={hideProfileAction}><SubmitButton className="btn btn-quiet btn-sm -ml-3 text-muted" pending={t("me.hiding")}><EyeOff size={15} aria-hidden="true" />{t("me.hide")}</SubmitButton></form>
              )}
              {p.status === "hidden" && (
                <form action={unhideProfileAction}><SubmitButton pending={t("common.sending")}>{t("me.show")}</SubmitButton></form>
              )}
            </div>
          </section>

          {fresh && nextSteps}

          {(!fresh || !!prefs) && (
<section className="card p-6 grid gap-4" aria-labelledby="suggested-h">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="suggested-h" className="font-sans tracking-normal font-bold text-lg flex items-center gap-2.5 scroll-mt-2"><span className="icon-tile size-9 rounded-xl"><Sparkles size={17} aria-hidden="true" /></span>{t("me.suggested")}</h2>
              <Link href="/me/preferences" className="text-sm">{prefs ? t("me.changePrefs") : t("me.setPrefs")}</Link>
            </div>
            {!prefs ? (
              <EmptyState icon={SlidersHorizontal} title={t("empty.prefsTitle")}
                actions={<Link href="/me/preferences" className="btn btn-secondary btn-wrap">{t("me.prefsCta")}</Link>}>
                {t("me.prefsIntro")}
              </EmptyState>
            ) : suggested.length === 0 ? (
              <EmptyState icon={Sparkles} title={t("empty.suggestTitle")}
                actions={<>
                  <Link href="/me/preferences" className="btn btn-secondary">{t("empty.widen")}</Link>
                  <Link href="/browse" className="btn btn-quiet">{t("empty.browseAll")}</Link>
                </>}>
                {t("empty.suggestBody")}
              </EmptyState>
            ) : (
              <ul className="snap-row md:grid md:grid-flow-row md:grid-cols-3 xl:grid-cols-4 md:overflow-visible -mx-1 px-1 pb-1 [grid-auto-columns:11.5rem] sm:[grid-auto-columns:13rem]">
                {suggested.map((c) => <SuggestionCard key={c.id} card={c} isMember={v.isMember} saved={v.seeking ? saved.has(c.id) : undefined} />)}
                {suggested.length < 4 && (
                  <li className="snap-start">
                    <Link href="/browse" className="card card-hover h-full min-h-56 p-5 grid content-center justify-items-center gap-3 text-center no-underline text-ink bg-glow border-dashed">
                      <span className="grid place-items-center size-12 rounded-full bg-brand text-white" aria-hidden="true"><ChevronRight size={22} /></span>
                      <span className="font-bold">{t("me.seeAll")}</span>
                      <span className="text-sm text-muted">{t("me.seeAllB")}</span>
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </section>
          )}

          {!fresh && (
<section className="card p-6 grid gap-1" aria-labelledby="matches-h">
            <h2 id="matches-h" className="font-sans tracking-normal font-bold text-lg flex items-center gap-2.5 scroll-mt-2"><span className="icon-tile size-9 rounded-xl"><HeartHandshake size={17} aria-hidden="true" /></span>{t("me.matches")}</h2>
            {ints.matches.length === 0 ? (
              <EmptyState icon={HeartHandshake} title={t("empty.matchesTitle")}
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
                    <Person key={r.id} r={r}>
                      {phone ? (
                        // Matched members: reach them from here (the number is theirs to see, by RLS).
                        <div className="flex gap-2 w-full pl-16 sm:w-auto sm:pl-0 sm:ml-auto [&>a:last-child]:flex-1 sm:[&>a:last-child]:flex-none">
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
              </ul>
            )}
            {ints.matches.length > 0 && (
              <p className="text-sm text-muted flex gap-1.5 items-start pt-2">
                <Shield size={16} aria-hidden="true" className="shrink-0 mt-0.5 text-ok" />
                <span>{t("sf.line")} <Link href="/safety" className="font-semibold">{t("sf.link")}</Link></span>
              </p>
            )}
          </section>
          )}

          {!fresh && ints.received.length === 0 && receivedSection}

          {!fresh && (
<section className="card p-6 grid gap-1" aria-labelledby="sent-h">
            <h2 id="sent-h" className="font-sans tracking-normal font-bold text-lg flex items-center gap-2.5 scroll-mt-2"><span className="icon-tile size-9 rounded-xl"><Send size={17} aria-hidden="true" /></span>{t("me.sent")}</h2>
            {ints.sent.length === 0 ? (
              <EmptyState icon={Send} title={t("empty.sentTitle")}
                actions={v.isMember
                  ? <Link href="/browse" className="btn btn-secondary">{t("common.browse")}</Link>
                  : <Link href="/membership" className="btn btn-secondary">{t("me.become")}</Link>}>
                {v.isMember ? t("empty.sentMember") : t("empty.sentNonMember")}
              </EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {ints.sent.map((r) => (
                  <Person key={r.id} r={r} when>
                    {r.status === "pending" ? (
                      <form action={withdrawInterestAction} className="flex items-center gap-2 w-full pl-16 sm:w-auto sm:pl-0 sm:ml-auto">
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
          </section>
          )}
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-24">
          <div className={`card p-5 grid gap-3 ${p.is_member ? "" : "bg-blush !border-rose/30"}`}>
            <h2 className="font-sans tracking-normal font-bold">{t("me.membership")}</h2>
            {p.is_member ? (
              <>
                <span className="badge badge-ok justify-self-start">{t("me.member")}</span>
                <p className="text-muted text-sm">
                  {t("me.since", { date: new Date(p.member_since!).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" }) })}
                </p>
              </>
            ) : (
              <>
                <p className="text-muted">{t("me.memberPitch")}</p>
                <Link href="/membership" className="btn btn-primary">{t("me.become")}</Link>
              </>
            )}
          </div>
          <div className="card p-2 grid text-sm">
            <div className="px-3 pt-3 pb-2">
              <h2 className="font-sans tracking-normal font-bold text-base">{t("me.accountBox")}</h2>
              <p className="text-muted truncate">{v.email}</p>
            </div>
            {[
              { href: "/me/saved", label: t("me.shortlist"), Icon: Bookmark },
              { href: "/me/account", label: t("me.account"), Icon: UserCog },
              { href: "/safety", label: t("me.safety"), Icon: Shield },
            ].map(({ href, label, Icon }) => (
              <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-ink font-semibold no-underline hover:bg-sunken">
                <Icon size={17} className="text-rose" aria-hidden="true" />{label}<ChevronRight size={16} className="ml-auto text-muted" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
