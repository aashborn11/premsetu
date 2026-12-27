import { TONGUES, tongueText } from "@/lib/tongues";
import { pricePaise } from "@/lib/plans";
import { HIDE_KEYS, VIEW_TOGGLE_KEYS } from "@/lib/i18n-keys";
import { gunaScores, myBirth } from "@/lib/astro/store";
import { usesKundali } from "@/lib/faith";
import { ageWindow } from "@/lib/age-window";

/** Every profile the filters allow, best Guna Milan first; profiles without birth details keep their usual order after them. */
async function rankByGuna(viewer: Viewer, f: Parameters<typeof browseIds>[1]) {
  const ids = await browseIds(viewer, f);
  const scores = await gunaScores(viewer.id, ids, 300);
  const pos = new Map(ids.map((id, i) => [id, i]));
  ids.sort((a, b) => (scores.get(b) ?? -1) - (scores.get(a) ?? -1) || pos.get(a)! - pos.get(b)!);
  return { ids, scores };
}
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { browse, browseIds, getMyProfile, getPrefs, openedIds, PAGE_SIZE, savedIds, type Viewer } from "@/lib/data";
import { DIETS, MARITAL, MIN_INCOMES, RELIGIONS, STATES, STUDIES, stateLabel, rupees } from "@/lib/fields";
import { currentViewer } from "@/lib/session";
import { browseSchema } from "@/lib/validation";
import { communityText, WORK_NAMES, workText } from "@/lib/words";
import { peopleGrid, ProfileCard } from "@/components/profile-card";
import { HiddenBar, HideButton } from "@/components/hide-person";
import { ViewToggle } from "@/components/view-toggle";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/avatar";
import { FilterToggle } from "@/components/filter-toggle";
import { LiveShowButton } from "@/components/live-show-button";
import { ChevronDown, HeartHandshake, Plus, SlidersHorizontal, X } from "lucide-react";
import type { Key } from "@/lib/i18n-dict";
import { getLang, getT } from "@/lib/i18n";
import { pick, heightText, optLabel, relLabel } from "@/lib/i18n-dict";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.browse") };
}
export const dynamic = "force-dynamic";

const AGES = Array.from({ length: 63 }, (_, i) => 18 + i);
const AGE_RANGES: [number, number][] = [[21, 25], [25, 30], [28, 33], [30, 35], [35, 45]];
const MIN_HEIGHTS = [150, 155, 160, 165, 170, 175, 180];

export default async function BrowsePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { noid, ...raw } = await searchParams;
  // The home page's age chips send "age=21-25": turn it into the usual from/to filters.
  if (raw.age !== undefined) {
    const q = new URLSearchParams(Object.entries(raw).filter((e): e is [string, string] => typeof e[1] === "string" && e[0] !== "age"));
    const m = /^(\d{2})-(\d{2})$/.exec(raw.age);
    if (m) { q.set("minAge", m[1]!); q.set("maxAge", m[2]!); }
    redirect(q.size ? `/browse?${q}` : "/browse");
  }
  const f = browseSchema.parse(raw);
  if (f.minAge > f.maxAge) [f.minAge, f.maxAge] = [f.maxAge, f.minAge];
  const [viewer, t] = await Promise.all([currentViewer(), getT()]);
  const [me, prefs] = viewer?.hasProfile ? await Promise.all([getMyProfile(viewer.id), getPrefs(viewer.id)]) : [null, null];
  // The ages below were ours to pick, not asked for: "Clear" would bring them straight back, so on their own they do not count.
  const startAges = !!me && raw.minAge === undefined && raw.maxAge === undefined;
  // No ages asked for: start where this person would (their saved range, or a few years around their own age).
  if (me && startAges) {
    const w = prefs ? { a: prefs.age_min, b: prefs.age_max } : ageWindow(me);
    f.minAge = w.a; f.maxAge = w.b;
  }
  const lang = await getLang();
  const hideS = pick(lang, HIDE_KEYS);
  // "Most gunas first" (members): every match's score is worked out on the server, then one page is shown in that order.
  const byGuna = viewer?.isMember && f.sort === "guna";
  const ranked = byGuna ? await rankByGuna(viewer, f) : null;
  const [{ cards, total: shown }, saved, opened] = await Promise.all([
    ranked ? browse(viewer, { ...f, ids: ranked.ids.slice((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE) }) : browse(viewer, f),
    viewer?.seeking ? savedIds(viewer.id) : null,
    viewer?.hasProfile ? openedIds(viewer.id) : null,
  ]);
  const total = ranked ? ranked.ids.length : shown;
  // Members with birth details see their Guna Milan score on each card (a number only).
  const gunas = ranked ? ranked.scores : viewer?.isMember ? await gunaScores(viewer.id, cards.map((c) => c.id)) : new Map<string, number>();
  // Gunas and manglik only for families who match kundalis (or who added birth details, or already filter by them).
  const kundali = !!f.manglik || !!byGuna || usesKundali(me?.religion, viewer?.isMember && me ? !!(await myBirth(viewer.id))?.place : false);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (page: number) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries({ ...raw, page: String(page) })) if (val) q.set(k, val);
    return `/browse?${q}`;
  };
  // Nothing found on page 1: work out which single filter, taken away, would show people.
  const relax: { key: Key; href: string; n: number }[] = [];
  let everyone = 0;
  let faces: { id: string; name: string; photo: boolean }[] = [];
  const ageSet = f.minAge > 18 || f.maxAge < 60;
  const EVERY_AGE = "/browse?minAge=18&maxAge=80";
  const anyFilter = !!(f.religion || f.state || f.photo || f.marital || f.diet || f.tongue || f.community || f.job || f.minIncome || f.manglik || f.minHeight || f.clean || f.fresh || ageSet);
  if (total === 0 && f.page === 1 && anyFilter) {
    const drops: [Key, string[], Partial<typeof f>][] = [];
    if (f.state) drops.push(["empty.drop.state", ["state"], { state: undefined }]);
    if (f.religion) drops.push(["empty.drop.religion", ["religion"], { religion: undefined }]);
    if (f.minAge > 18 || f.maxAge < 80) drops.push(["empty.drop.age", ["minAge", "maxAge"], { minAge: 18, maxAge: 80 }]);
    if (f.photo) drops.push(["empty.drop.photo", ["photo"], { photo: undefined }]);
    if (viewer && f.fresh) drops.push(["empty.drop.fresh", ["fresh"], { fresh: undefined }]);
    if (viewer?.isMember) {
      if (f.marital) drops.push(["empty.drop.marital", ["marital"], { marital: undefined }]);
      if (f.diet) drops.push(["empty.drop.diet", ["diet"], { diet: undefined }]);
      if (f.tongue) drops.push(["empty.drop.tongue", ["tongue"], { tongue: undefined }]);
      if (f.community) drops.push(["empty.drop.community", ["community"], { community: undefined }]);
      if (f.job) drops.push(["empty.drop.job", ["job"], { job: undefined }]);
      if (f.minIncome) drops.push(["empty.drop.income", ["minIncome"], { minIncome: undefined }]);
      if (f.manglik) drops.push(["empty.drop.manglik", ["manglik"], { manglik: undefined }]);
      if (f.clean) drops.push(["empty.drop.clean", ["clean"], { clean: undefined }]);
      if (f.minHeight) drops.push(["empty.drop.height", ["minHeight"], { minHeight: undefined }]);
    }
    const counts = await Promise.all(drops.map(([, , change]) => browse(viewer, { ...f, ...change, page: 1 }).then((r) => r.total)));
    drops.forEach(([key, names, change], i) => {
      if (!counts[i]) return;
      const q = new URLSearchParams();
      for (const [k, val] of Object.entries(raw)) if (val && k !== "page" && !names.includes(k)) q.set(k, val);
      if ("minAge" in change) { q.set("minAge", "18"); q.set("maxAge", "80"); }
      relax.push({ key, href: `/browse?${q}`, n: counts[i]! });
    });
    if (relax.length === 0) {
      const all = await browse(viewer, { minAge: 18, maxAge: 80, page: 1, seek: f.seek });
      everyone = all.total;
      faces = all.cards.slice(0, 4).map((c) => ({ id: c.id, name: c.name, photo: !!c.photo_shown }));
    }
  }
  // The filters in use, each as a chip that removes just that one.
  const without = (...keys: string[]) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries(raw)) if (val && k !== "page" && !keys.includes(k)) q.set(k, val);
    const qs = q.toString();
    return qs ? `/browse?${qs}` : "/browse";
  };
  // Quick filters: one tap adds a common filter (it then shows up as a chip with an X).
  const add = (set: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries({ ...raw, ...set })) if (val && k !== "page") q.set(k, val);
    return `/browse?${q}`;
  };
  const chips: { label: string; href: string }[] = [];
  if (ageSet) chips.push({ label: t("browse.ageChip", { a: f.minAge, b: f.maxAge }), href: me ? add({ minAge: "18", maxAge: "80" }) : without("minAge", "maxAge") });
  if (f.religion) chips.push({ label: relLabel(t, f.religion) ?? f.religion, href: without("religion") });
  if (f.state) chips.push({ label: stateLabel(lang, f.state), href: without("state") });
  if (viewer?.isMember && f.marital) chips.push({ label: optLabel(t, f.marital) ?? f.marital, href: without("marital") });
  if (viewer?.isMember && f.diet) chips.push({ label: optLabel(t, f.diet) ?? f.diet, href: without("diet") });
  if (viewer?.isMember && f.tongue) chips.push({ label: tongueText(lang, f.tongue) ?? f.tongue, href: without("tongue") });
  if (viewer?.isMember && f.community) chips.push({ label: communityText(lang, f.community) ?? f.community, href: without("community") });
  if (viewer?.isMember && f.job) chips.push({ label: workText(lang, f.job) ?? f.job, href: without("job") });
  if (viewer?.isMember && f.minIncome) chips.push({ label: t("browse.incomeChip", { n: f.minIncome }), href: without("minIncome") });
  if (viewer?.isMember && f.manglik) chips.push({ label: optLabel(t, f.manglik) ?? f.manglik, href: without("manglik") });
  if (viewer?.isMember && f.minHeight) chips.push({ label: t("browse.heightChip", { h: heightText(t, f.minHeight, false) ?? "" }), href: without("minHeight") });
  if (viewer?.isMember && f.clean) chips.push({ label: t("browse.clean"), href: without("clean") });
  if (viewer && f.fresh) chips.push({ label: t("browse.fresh"), href: without("fresh") });
  if (f.photo) chips.push({ label: t("browse.withPhoto"), href: without("photo") });
  if (viewer?.isMember && f.sort === "active") chips.push({ label: t("browse.qActive"), href: without("sort") });
  if (byGuna) chips.push({ label: t("browse.byGuna"), href: without("sort") });
  const myState = me?.state && (STATES as readonly string[]).includes(me.state) ? me.state : null;
  const quick: { label: string; href: string; prefs?: boolean }[] = [];
  // Saved partner preferences, as one tap. Browse takes one religion, state and status, so a list of several stays open.
  if (prefs) {
    const one = (xs: string[]) => (xs.length === 1 ? xs[0]! : "");
    const set: Record<string, string> = {
      minAge: String(prefs.age_min), maxAge: String(prefs.age_max),
      religion: one(prefs.religions), state: one(prefs.states), marital: viewer?.isMember ? one(prefs.marital) : "",
      // Browse's manglik filter shows only "not manglik", a little narrower than the saved "leave out manglik".
      manglik: viewer?.isMember && prefs.no_manglik ? "no" : "",
      minHeight: viewer?.isMember && prefs.min_height ? String(prefs.min_height) : "",
      community: viewer?.isMember && prefs.community ? prefs.community : "",
      // Browse filters one diet: "veg" is the closest to the saved "veg or vegan".
      diet: viewer?.isMember && prefs.veg_only ? "veg" : "",
    };
    const q = new URLSearchParams();
    for (const [k, val] of Object.entries({ ...raw, ...set })) if (val && k !== "page") q.set(k, val);
    const href = `/browse?${q}`;
    const same = f.minAge === prefs.age_min && f.maxAge === prefs.age_max && (f.religion ?? "") === set.religion &&
      (f.state ?? "") === set.state && (!viewer?.isMember || ((f.marital ?? "") === set.marital &&
        (f.manglik ?? "") === set.manglik && (f.minHeight ? String(f.minHeight) : "") === set.minHeight && (f.community ?? "") === set.community && (!prefs.veg_only || f.diet === "veg")));
    if (!same) quick.push({ label: t("browse.qPrefs"), href, prefs: true });
  }
  // Worth offering only once some of these people have been opened.
  if (opened && !f.fresh && cards.some((c) => opened.has(c.id))) quick.push({ label: t("browse.fresh"), href: add({ fresh: "1" }) });
  if (myState && !f.state) quick.push({ label: t("browse.qState", { s: stateLabel(lang, myState) }), href: add({ state: myState }) });
  // Only members see photos, so only they are offered the filter.
  if (viewer?.isMember && !f.photo) quick.push({ label: t("browse.withPhoto"), href: add({ photo: "1" }) });
  if (viewer?.isMember) {
    if (f.sort !== "active") quick.push({ label: t("browse.qActive"), href: add({ sort: "active" }) });
    if (f.sort !== "guna" && gunas.size) quick.push({ label: t("browse.byGuna"), href: add({ sort: "guna" }) });
    if (!f.diet) quick.push({ label: optLabel(t, "veg") ?? "veg", href: add({ diet: "veg" }) });
    if (!f.marital) quick.push({ label: optLabel(t, "never_married") ?? "never_married", href: add({ marital: "never_married" }) });
    if (kundali && !f.manglik) quick.push({ label: optLabel(t, "no") ?? "no", href: add({ manglik: "no" }) });
  }
  // One line for the phone filter bar: the main three always, then any extra filter that is on.
  const summary = [
    `${f.minAge}–${f.maxAge}`,
    f.religion ? relLabel(t, f.religion) ?? f.religion : t("browse.any"),
    f.state ? stateLabel(lang, f.state) : t("browse.anywhere"),
    ...(viewer?.isMember ? [f.marital && optLabel(t, f.marital), f.diet && optLabel(t, f.diet), tongueText(lang, f.tongue), communityText(lang, f.community), workText(lang, f.job), f.minIncome && t("browse.incomeChip", { n: f.minIncome }),
      f.manglik && optLabel(t, f.manglik), f.minHeight && t("browse.heightChip", { h: heightText(t, f.minHeight, false) ?? "" }), f.clean && t("browse.clean")] : []),
    f.photo ? t("browse.withPhoto") : null, viewer && f.fresh ? t("browse.fresh") : null,
  ].filter(Boolean).join(" · ");
  const moreN = [f.marital, f.diet, f.tongue, f.community, f.job, f.minIncome, f.manglik, f.minHeight, f.clean, f.photo, viewer && f.fresh, f.sort !== "new" ? f.sort : null].filter(Boolean).length;
  const more = moreN > 0;
  const seek = viewer?.seeking ?? f.seek;
  const title = seek === "female" ? t("browse.title.female") : seek === "male" ? t("browse.title.male") : t("browse.title.profiles");
  // No profile of their own (visitors, the team): a Brides / Grooms switch, the first question on any matrimony site.
  const segs = viewer?.seeking ? [] : ([[undefined, "browse.seg.all"], ["female", "browse.seg.female"], ["male", "browse.seg.male"]] as const)
    .map(([val, key]) => {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(raw)) if (v && k !== "page" && k !== "seek") q.set(k, v);
      if (val) q.set("seek", val);
      const qs = q.toString();
      return { label: t(key), href: qs ? `/browse?${qs}` : "/browse", on: f.seek === val };
    });

  const idFinder = (id: string) => (
    <>
      <summary className="inline-flex min-h-11 items-center cursor-pointer font-semibold text-rose-ink underline underline-offset-4 decoration-rose/40 list-none [&::-webkit-details-marker]:hidden">{t("ref.find")}</summary>
      <form action="/id" method="get" className="mt-1 inline-flex gap-1.5">
        <label htmlFor={id} className="sr-only">{t("ref.line")}</label>
        <input id={id} name="q" className="input !min-h-11 !py-1.5 w-36 uppercase tracking-wide" placeholder={t("ref.ph")} inputMode="text"
               autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} required />
        <button type="submit" className="btn btn-secondary btn-sm min-h-11">{t("ref.go")}</button>
      </form>
    </>
  );

  return (
    <div className="container-page py-4 sm:py-10 grid gap-4 sm:gap-8">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-x-6 [&>.notice]:col-span-full">
        {/* One line on a phone: what this is, how many, and the view switch, so the first person starts near the top. */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h1 className="text-[1.75rem] leading-tight sm:text-4xl font-semibold">{title}</h1>
            {total > 0 && cards.length > 0 && (
              <div role="status"><h2 className="font-sans font-bold text-base tracking-normal text-muted">{`${total} ${total === 1 ? t("browse.person") : t("browse.people")}`}</h2></div>
            )}
          </div>
          {viewer?.isMember && cards.length > 0 && <ViewToggle listId="browse-list" s={pick(lang, VIEW_TOGGLE_KEYS)} />}
        </div>
        {segs.length > 0 && (
          <nav aria-label={t("browse.seg")} className="justify-self-start inline-flex rounded-full border border-line-strong bg-surface p-1 my-1">
            {segs.map((sg) => (
              <Link key={sg.href} href={sg.href} aria-current={sg.on ? "page" : undefined}
                className={`rounded-full px-4 min-h-10 inline-flex items-center text-sm font-bold no-underline transition-colors ${sg.on ? "bg-action text-white" : "text-ink hover:bg-blush"}`}>
                {sg.label}
              </Link>
            ))}
          </nav>
        )}
        {/* Most people browse; the few with an ID from a relative open this small box. On a phone it waits under the list,
            unless the last ID was wrong. */}
        <details className={`text-sm sm:col-start-2 sm:row-start-1 sm:text-right ${noid ? "" : "max-sm:hidden"}`} open={!!noid}>{idFinder("ref-q")}</details>
        {noid && <p className="notice notice-warn" role="status">{t(noid === "bad" ? "ref.bad" : noid === "busy" ? "err.busy" : "ref.none")}</p>}
        {!viewer && <p className="col-span-full max-w-2xl text-muted max-sm:text-sm">{t("browse.openTo")} <Link href="/register" className="font-semibold">{t("nav.create")}</Link></p>}
        {viewer && !viewer.isMember && (
          <p className="notice notice-info">
            {t("browse.memberA")} <Link href="/membership" className="font-semibold">{t("browse.memberB", { price: rupees(pricePaise("silver")) })}</Link>
          </p>
        )}
      </div>

      <form method="get" className="card px-3 py-2 sm:p-5 grid gap-4" aria-label={t("browse.filter")}>
       {!viewer?.seeking && f.seek && <input type="hidden" name="seek" value={f.seek} />}
       <FilterToggle label={t("browse.filtersBtn")} count={chips.length} countLabel={chips.length === 1 ? t("browse.filterOn") : t("browse.filtersOn", { n: chips.length })}
         summary={summary}>
       {/* Common age ranges as one-tap links; the dropdowns below stay for exact ages. */}
       <div className="flex flex-wrap items-center gap-2 lg:hidden" role="group" aria-label={t("p.age")}>
        <span className="text-sm font-bold mr-1">{t("p.age")}</span>
        {AGE_RANGES.map(([a, b]) => {
          const on = f.minAge === a && f.maxAge === b;
          return (
            <Link key={a} href={add({ minAge: String(a), maxAge: String(b) })} aria-current={on ? "true" : undefined} aria-label={`${t("p.age")} ${a}–${b}`}
              className={`chip chip-sm no-underline ${on ? "!border-rose bg-rose-soft text-rose-ink" : "text-ink"}`}>{a}–{b}</Link>
          );
        })}
       </div>
       <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] items-end">
        <div className="field">
          <label htmlFor="minAge">{t("browse.ageFrom")}</label>
          <select id="minAge" name="minAge" className="input" defaultValue={f.minAge}>
            {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="maxAge">{t("browse.ageTo")}</label>
          <select id="maxAge" name="maxAge" className="input" defaultValue={f.maxAge}>
            {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="religion">{t("browse.religion")}</label>
          <select id="religion" name="religion" className="input" defaultValue={f.religion ?? ""}>
            <option value="">{t("browse.any")}</option>
            {RELIGIONS.map((r) => <option key={r} value={r}>{relLabel(t, r)}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="state">{t("browse.state")}</label>
          <select id="state" name="state" className="input" defaultValue={f.state ?? ""}>
            <option value="">{t("browse.anywhere")}</option>
            {STATES.map((s) => <option key={s} value={s}>{stateLabel(lang, s)}</option>)}
          </select>
        </div>
        <div className="flex gap-2 col-span-2 lg:col-span-1">
          <LiveShowButton key={new URLSearchParams(Object.entries(raw).filter((e): e is [string, string] => !!e[1])).toString()} className="btn btn-primary btn-wrap flex-1 lg:flex-none" initial={total} labels={{ n: t("browse.showN"), one: t("browse.show1"), none: t("browse.show0") }} />
          {/* "Clear" only when something is set: with nothing to clear it is a button that does nothing. */}
          {chips.length > (startAges ? 1 : 0) && <Link href="/browse" className="btn btn-quiet">{t("browse.clear")}</Link>}
        </div>
       </div>
        <details open={more} className="group">
          <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-1.5 rounded-full px-2 py-1 -mx-2 text-sm font-semibold text-rose-ink hover:bg-blush w-fit">
            <SlidersHorizontal size={15} aria-hidden="true" />{t("browse.more")}
            {moreN > 0 && <><span aria-hidden="true" className="grid place-items-center min-w-5 h-5 px-1 rounded-full bg-action text-white text-[0.7rem] font-bold">{moreN}</span><span className="sr-only">({moreN === 1 ? t("browse.filterOn") : t("browse.filtersOn", { n: moreN })})</span></>}
            <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end mt-4">
            {viewer?.isMember ? (
              <>
                {/* What families ask first after faith and place. */}
                <div className="field">
                  <label htmlFor="job">{t("browse.job")}</label>
                  <input id="job" name="job" className="input" defaultValue={f.job ? workText(lang, f.job) ?? f.job : ""} placeholder={t("browse.jobPh")} maxLength={40} autoComplete="off" list="job-list" />
                  <datalist id="job-list">{[...WORK_NAMES.map((x) => workText(lang, x) ?? x), ...STUDIES].map((x) => <option key={x} value={x} />)}</datalist>
                </div>
                <div className="field">
                  <label htmlFor="minIncome">{t("browse.income")}</label>
                  <select id="minIncome" name="minIncome" className="input" defaultValue={f.minIncome ? String(f.minIncome) : ""}>
                    <option value="">{t("browse.any")}</option>
                    {[...new Set([...MIN_INCOMES, ...(f.minIncome ? [f.minIncome] : [])])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{t("p.lakh", { n })}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="marital">{t("browse.marital")}</label>
                  <select id="marital" name="marital" className="input" defaultValue={f.marital ?? ""}>
                    <option value="">{t("browse.any")}</option>
                    {MARITAL.map((m) => <option key={m.value} value={m.value}>{optLabel(t, m.value)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="diet">{t("browse.diet")}</label>
                  <select id="diet" name="diet" className="input" defaultValue={f.diet ?? ""}>
                    <option value="">{t("browse.any")}</option>
                    {DIETS.map((m) => <option key={m.value} value={m.value}>{optLabel(t, m.value)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="tongue">{t("browse.tongue")}</label>
                  <input id="tongue" name="tongue" className="input" defaultValue={f.tongue ?? ""} placeholder={t("browse.any")} maxLength={40} list="tongue-list" />
                  <datalist id="tongue-list">{TONGUES.map((x) => <option key={x} value={x} />)}</datalist>
                </div>
                <div className="field">
                  <label htmlFor="community">{t("browse.community")}</label>
                  <input id="community" name="community" className="input" defaultValue={f.community ?? ""} placeholder={t("browse.communityPh")} maxLength={40} autoComplete="off" />
                </div>
                {kundali && <div className="field">
                  <label htmlFor="manglik">{t("browse.manglik")}</label>
                  <select id="manglik" name="manglik" className="input" defaultValue={f.manglik ?? ""}>
                    <option value="">{t("browse.any")}</option>
                    <option value="no">{optLabel(t, "no")}</option>
                    <option value="yes">{optLabel(t, "yes")}</option>
                  </select>
                </div>}
                <div className="field">
                  <label htmlFor="minHeight">{t("browse.minHeight")}</label>
                  <select id="minHeight" name="minHeight" className="input" defaultValue={f.minHeight ? String(f.minHeight) : ""}>
                    <option value="">{t("browse.any")}</option>
                    {MIN_HEIGHTS.map((h) => <option key={h} value={h}>{heightText(t, h, false)}</option>)}
                  </select>
                </div>
              </>
            ) : null}
            <div className="field">
              <label htmlFor="sort">{t("browse.order")}</label>
              <select id="sort" name="sort" className="input" defaultValue={f.sort}>
                <option value="new">{t("browse.recent")}</option>
                <option value="age">{t("browse.youngest")}</option>
                {viewer?.isMember && <option value="active">{t("browse.byActive")}</option>}
                {viewer?.isMember && kundali && <option value="guna">{t("browse.byGuna")}</option>}
              </select>
            </div>
            {viewer?.isMember && (
              <label className="flex gap-2 items-center h-11 font-medium">
                <input type="checkbox" name="clean" value="1" defaultChecked={!!f.clean} className="size-4" />
                {t("browse.clean")}
              </label>
            )}
            {viewer?.isMember && <label className="flex gap-2 items-center h-11 font-medium">
              <input type="checkbox" name="photo" value="1" defaultChecked={!!f.photo} className="size-4" />
              {t("browse.photo")}
            </label>}
            {viewer?.hasProfile && <label className="flex gap-2 items-center h-11 font-medium">
              <input type="checkbox" name="fresh" value="1" defaultChecked={!!f.fresh} className="size-4" />
              {t("browse.fresh")}
            </label>}
            {!viewer?.isMember && <p className="text-sm text-muted sm:col-span-full">{t("browse.memberOnly")}</p>}
          </div>
        </details>
       </FilterToggle>
      </form>

      {/* One scrolling row: filters that are on (tap to remove), then quick ones to add (only while people show). */}
      {(chips.length > 0 || (total > 0 && quick.length > 0)) && (
        <div className="-mt-1 sm:-mt-4 -mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar sm:flex-wrap py-0.5">
          {chips.length > 0 && <span className="sr-only">{t("browse.active")}:</span>}
          {chips.map((c) => (
            <Link key={c.href} href={c.href} className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-transparent bg-rose-soft text-rose-ink pl-3.5 pr-2.5 py-1.5 text-sm font-semibold no-underline hover:bg-rose hover:text-white transition-colors"
              aria-label={t("browse.removeFilter", { f: c.label })}>
              {c.label}<X size={15} aria-hidden="true" />
            </Link>
          ))}
          {total > 0 && quick.length > 0 && <span className="sr-only">{t("browse.quick")}:</span>}
          {total > 0 && quick.map((c) => (
            <Link key={c.href} href={c.href} className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface text-ink pl-2.5 pr-3.5 py-1.5 text-sm font-semibold no-underline hover:border-rose hover:text-rose-ink transition-colors">
              {c.prefs ? <SlidersHorizontal size={15} aria-hidden="true" className="text-rose" /> : <Plus size={15} aria-hidden="true" className="text-rose" />}{c.label}
            </Link>
          ))}
        </div>
      )}
      {viewer?.seeking && cards.length > 0 && <HiddenBar viewer={viewer.id} ids={cards.map((c) => c.id)} listId="browse-list" s={hideS} />}
      {total === 0 && f.page > 1 && (
        <div className="card px-6" role="status">
          <EmptyState art="search" title={t("empty.pageTitle")}
            actions={<Link href={link(1)} className="btn btn-secondary">{t("empty.firstPage")}</Link>}>
            {t("empty.pageBody")}
          </EmptyState>
        </div>
      )}
      {total === 0 && f.page === 1 && (
        <div className="card px-6" role="status">
          {anyFilter ? (
            <EmptyState art="search" title={t("empty.browseTitle")}
              actions={<>
                {relax.map((r) => <Link key={r.key} href={r.href} className="btn btn-secondary">{t(r.key, { n: r.n })}</Link>)}
                <Link href={relax.length && !me ? "/browse" : EVERY_AGE} className={relax.length ? "btn btn-quiet" : "btn btn-primary btn-wrap"}>
                  {/* Who is waiting past the filters: a few faces, so clearing them feels worth it. */}
                  {!relax.length && faces.length > 0 && (
                    <span className="flex -space-x-2 shrink-0" aria-hidden="true">
                      {faces.map((x) => <span key={x.id} className="rounded-full ring-2 ring-action"><Avatar id={x.id} name={x.name} showPhoto={x.photo} size={26} alt="" /></span>)}
                    </span>
                  )}
                  {relax.length || !everyone ? t("empty.clearAll") : t("empty.seeAll", { n: everyone })}
                </Link>
              </>}>
              {relax.length > 0 ? t("empty.browseBody") : t("empty.browseBodyAll")}
            </EmptyState>
          ) : (
            <EmptyState art="everyone" title={t("empty.browseNoneTitle")}>{t("empty.browseNoneBody")}</EmptyState>
          )}
        </div>
      )}

      {cards.length > 0 && (
        <ul id="browse-list" className={peopleGrid(!!viewer?.isMember)}>
          {cards.map((c) => (
            <ProfileCard key={c.id} card={{ ...c, opened: opened?.has(c.id) }} isMember={!!viewer?.isMember} saved={saved ? saved.has(c.id) : undefined} guna={gunas.get(c.id)}
              ask={!!viewer?.isMember} corner={viewer?.seeking && !c.rel ? <HideButton viewer={viewer.id} id={c.id} name={c.name.trim().split(/\s+/)[0] || c.name} s={hideS} /> : undefined} />
          ))}
        </ul>
      )}

      {/* Visitors and non-members reach the end of a list of locked cards: one clear next step there. */}
      {cards.length > 0 && (!viewer || (viewer.hasProfile && !viewer.isMember)) && (
        <section className="card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4" aria-labelledby="bend-h">
          <span className="grid place-items-center size-12 shrink-0 rounded-full bg-rose-soft text-rose" aria-hidden="true"><HeartHandshake size={24} /></span>
          <div className="grid gap-1 flex-1">
            <h2 id="bend-h" className="text-xl font-semibold">{t("bend.title")}</h2>
            <p className="text-muted">{viewer ? t("bend.member") : t("bend.visitor")}</p>
          </div>
          {viewer ? (
            <Link href="/membership" className="btn btn-primary btn-wrap">{t("me.become")}</Link>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/register" className="btn btn-primary btn-wrap">{t("nav.create")}</Link>
              <Link href="/login?next=/browse" className="btn btn-quiet">{t("nav.login")}</Link>
            </div>
          )}
        </section>
      )}

      {pages > 1 && (
        <nav aria-label={t("a11y.pages")} className="flex items-center justify-center gap-3">
          {f.page > 1 && <Link href={link(f.page - 1)} className="btn btn-secondary">{t("browse.prev")}</Link>}
          <span className="text-muted">{t("browse.page", { n: f.page, total: pages })}</span>
          {f.page < pages && <Link href={link(f.page + 1)} className="btn btn-secondary">{t("browse.next")}</Link>}
        </nav>
      )}
      {!noid && <details className="text-sm text-center sm:hidden">{idFinder("ref-q2")}</details>}
    </div>
  );
}
