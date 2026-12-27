import { AwayNote } from "@/components/away-note";
import { tongueText } from "@/lib/tongues";
import type { Metadata } from "next";
import { NOTE_KEYS } from "@/lib/i18n-keys";
import Link from "next/link";
import { MeHead } from "@/components/me-head";
import { z } from "zod";
import { browse, compareProfiles, getMyProfile, getPrefs, myShortlist, awayPeople, suggestions, type Card, type Profile } from "@/lib/data";
import { requireViewer } from "@/lib/session";
import { gunaScores } from "@/lib/astro/store";
import { ageWindow } from "@/lib/age-window";
import { peopleGrid, ProfileCard } from "@/components/profile-card";
import { getLang, getT } from "@/lib/i18n";
import { NoteFilter, NoteTags } from "@/components/private-note";
import { pick, heightText, incomeText, maritalLabel, optLabel, relLabel, type Key, type T } from "@/lib/i18n-dict";
import { cityText, placeText, workText } from "@/lib/words";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/avatar";
import { Columns3, Lock, Send, UsersRound, X } from "lucide-react";
import { FamilyAnswers, FamilyPanel } from "@/components/family-panel";
import { familyVotes, myFamilyLink } from "@/lib/family";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.shortlist"), robots: { index: false } };
}

const uuid = z.string().uuid();
const same = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

type Row = { label: string; cells: { text: string | null; same: boolean; best?: boolean }[] };

/** The rows of the side-by-side view: full facts for members, the public card facts otherwise. */
function compareRows(t: T, people: (Profile | Card)[], full: boolean, me: Profile | null, lang: "en" | "hi" = "en"): Row[] {
  const p = (x: Profile | Card) => x as Profile;
  const row = (label: string, get: (x: Profile | Card) => string | null, sameAs?: (x: Profile | Card) => boolean): Row => ({
    label,
    cells: people.map((x) => ({ text: get(x), same: !!me && !!sameAs?.(x) })),
  });
  const rows: Row[] = [
    row(t("p.age"), (x) => `${x.age}`),
    row(t("p.lives"), (x) => placeText(x.city, x.state, lang) || null, (x) => same(me?.state, x.state)),
    row(t("p.religion"), (x) => relLabel(t, x.religion), (x) => same(me?.religion, x.religion)),
    row(t("p.work"), (x) => workText(lang, x.profession, x.gender)),
  ];
  if (!full) return rows;
  return rows.concat([
    row(t("p.education"), (x) => p(x).education),
    row(t("p.income"), (x) => incomeText(t, p(x).annual_income_lakh)),
    row(t("p.height"), (x) => heightText(t, p(x).height_cm)),
    row(t("p.tongue"), (x) => tongueText(lang, p(x).mother_tongue), (x) => same(me?.mother_tongue, p(x).mother_tongue)),
    row(t("p.diet"), (x) => optLabel(t, p(x).diet), (x) => same(me?.diet, p(x).diet)),
    row(t("p.smokes"), (x) => (p(x).smokes ? t(`hb.${p(x).smokes}` as Key) : null), (x) => same(me?.smokes, p(x).smokes)),
    row(t("p.drinks"), (x) => (p(x).drinks ? t(`hb.${p(x).drinks}` as Key) : null), (x) => same(me?.drinks, p(x).drinks)),
    row(t("p.moves"), (x) => (p(x).moves ? t(`mv.${p(x).moves}` as Key) : null)),
    row(t("p.family"), (x) => optLabel(t, p(x).family_type), (x) => same(me?.family_type, p(x).family_type)),
    row(t("p.marital"), (x) => maritalLabel(t, p(x).marital_status, p(x).gender)),
  ]);
}

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  const v = await requireViewer("/me/saved");
  const [cards, away, sp] = await Promise.all([myShortlist(v.id), awayPeople(v.id, "saved"), searchParams]);
  const t = await getT();
  const lang = await getLang();
  const noteS = pick(lang, NOTE_KEYS);
  // Empty shortlist: offer a few suggested people to start with instead of a dead end.
  let ideas: Awaited<ReturnType<typeof suggestions>> = [];
  // A short list gets a few more to consider underneath, so the page never ends in a dead end.
  if (cards.length < 4 && v.seeking) {
    const prefs = await getPrefs(v.id);
    const savedIds = new Set(cards.map((c) => c.id));
    // No preferences yet: the newest profiles around their own age, so an empty shortlist still has someone to heart.
    const own = prefs ? null : await getMyProfile(v.id);
    const w = own ? ageWindow(own) : { a: 18, b: 80 };
    const pool = prefs ? await suggestions(v, prefs) : (await browse(v, { minAge: w.a, maxAge: w.b, page: 1, sort: "new" })).cards;
    ideas = pool.filter((c) => !savedIds.has(c.id)).slice(0, 4);
  }
  // Members with birth details see the Guna Milan score on each card: handy for comparing.
  const gunas = v.isMember ? await gunaScores(v.id, [...cards, ...ideas].map((c) => c.id)) : new Map<string, number>();

  const [famLink, votes] = await Promise.all([myFamilyLink(v.id), familyVotes(v.id)]);
  const voters = [...new Set(cards.flatMap((c) => (votes.get(c.id) ?? []).map((x) => x.voter)))];

  // Side by side: ?c=<id>&c=<id>… (people on my own shortlist only, at most three).
  const asked = [...new Set([sp.c ?? []].flat())].filter((x) => uuid.safeParse(x).success);
  const picked = cards.filter((c) => asked.includes(c.id));
  const chosen = picked.slice(0, 3);
  const comparing = asked.length > 0;
  let rows: Row[] = [];
  let full = false;
  if (chosen.length >= 2) {
    const [profiles, me] = await Promise.all([compareProfiles(v.id, chosen.map((c) => c.id)), v.hasProfile ? getMyProfile(v.id) : null]);
    full = profiles.length === chosen.length;
    const people = full ? chosen.map((c) => profiles.find((x) => x.id === c.id)!) : chosen;
    rows = compareRows(t, people, full, me, lang);
    // Guna Milan in the comparison too, for members who added birth details (a number only).
    if (full && chosen.some((c) => gunas.has(c.id))) {
      const top = Math.max(...chosen.map((c) => gunas.get(c.id) ?? -1));
      const ties = chosen.filter((c) => gunas.get(c.id) === top).length;
      rows.unshift({ label: t("gm.title"), cells: chosen.map((c) => {
        const g = gunas.get(c.id);
        // The highest score is marked, unless everyone has the same.
        return { text: g === undefined ? null : `${g % 1 ? g.toFixed(1) : g}/36`, same: false, best: g === top && ties < chosen.length };
      }) });
    }
  }

  // The family's answers side by side: "2 yes, 1 let's talk".
  if (rows.length && chosen.some((c) => votes.has(c.id))) {
    rows.unshift({ label: t("cmp.family"), cells: chosen.map((c) => ({
      text: (["yes", "talk", "no"] as const).map((a) => [votes.get(c.id)?.filter((x) => x.answer === a).length ?? 0, t(`fam.${a}`)] as const).filter(([n]) => n > 0).map(([n, w]) => `${n} ${w.toLowerCase()}`).join(", ") || null,
      same: false,
    })) });
  }

  const compare = cards.length >= 2 && (
    <section id="compare" className="card p-4 sm:p-6 grid gap-4 scroll-mt-24" aria-labelledby="cmp-h">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <h2 id="cmp-h" className="text-xl font-semibold flex items-center gap-2"><Columns3 size={20} aria-hidden="true" />{t("cmp.title")}</h2>
          <p className="text-sm text-muted">{t("cmp.pick")}</p>
        </div>
        {comparing && (
          <Link href="/me/saved" className="btn btn-quiet btn-sm shrink-0"><X size={16} aria-hidden="true" />{t("cmp.close")}</Link>
        )}
      </div>
      <form action="/me/saved#compare" method="get" className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          {cards.map((c) => (
            <label key={c.id} className="chip chip-sm chip-check">
              {/* With three or fewer saved, all start ticked so Compare is one tap. */}
              <input type="checkbox" name="c" value={c.id} defaultChecked={comparing ? asked.includes(c.id) : cards.length <= 3} />
              {c.name}
            </label>
          ))}
        </div>
        <button type="submit" className="btn btn-primary justify-self-start">{t("cmp.go")}</button>
      </form>

      {comparing && chosen.length < 2 && <p className="notice" role="status">{t("cmp.need2")}</p>}
      {picked.length > 3 && <p className="hint" role="status">{t("cmp.max")}</p>}

      {rows.length > 0 && (
        <div className="grid gap-0 border-t border-line pt-2" role="table" aria-label={t("cmp.title")}>
          <div role="row" className="grid gap-2 py-2" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0, 1fr))` }}>
            {chosen.map((c) => (
              <Link key={c.id} role="columnheader" href={`/p/${c.id}`} className="grid justify-items-center gap-1.5 text-center no-underline text-ink font-semibold">
                <Avatar id={c.id} name={c.name} showPhoto={!!c.photo_shown} size={56} alt="" />
                <span className="leading-tight">{c.name}</span>
              </Link>
            ))}
          </div>
          {rows.map((r) => (
            <div key={r.label} role="row" className="grid gap-1 py-2.5 border-t border-line">
              <span role="rowheader" className="text-xs font-bold uppercase tracking-wide text-muted">{r.label}</span>
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${chosen.length}, minmax(0, 1fr))` }}>
                {r.cells.map((cell, i) => (
                  <span key={i} role="cell" className={`text-sm text-center break-words rounded-xl px-1.5 py-1 ${cell.same ? "bg-rose-soft text-rose-ink font-semibold" : cell.best ? "bg-ok-soft text-ok font-bold" : ""}`}>
                    {cell.text ?? "—"}
                    {cell.same && <span className="sr-only"> ({t("cmp.same")})</span>}
                    {cell.best && <span className="sr-only"> ({t("cmp.best")})</span>}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted pt-3 border-t border-line">
            {rows.some((r) => r.cells.some((c) => c.same)) && (
              <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-rose-soft border border-rose/30" aria-hidden="true" />{t("cmp.same")}</span>
            )}
            {!full && <span className="inline-flex items-center gap-1.5"><Lock size={12} aria-hidden="true" />{t("cmp.lock")}</span>}
          </p>
        </div>
      )}
    </section>
  );

  return (
    <div className="container-page pt-6 pb-10 grid gap-6">
      <MeHead back={t("common.back")} title={t("me.shortlist")} lead={t("sl.lead")} />
      {/* The people come first; what can be done with the list is one tap away and stands under it. */}
      {cards.length > 0 && !comparing && (
        <nav className="flex flex-wrap gap-2 -mt-2" aria-label={t("me.shortlist")}>
          <a href="#family" className="btn btn-secondary btn-sm"><UsersRound size={16} aria-hidden="true" />{t("sl.askShort")}</a>
          {cards.length >= 2 && <a href="#compare" className="btn btn-secondary btn-sm"><Columns3 size={16} aria-hidden="true" />{t("cmp.go")}</a>}
        </nav>
      )}
      {comparing && compare}
      {cards.length === 0 ? (
        <div className="card px-6">
          <EmptyState art="saved" title={t("empty.slTitle")}
            actions={<Link href="/browse" className="btn btn-primary">{t("common.browse")}</Link>}>
            {t("empty.slBody")}
          </EmptyState>
        </div>
      ) : null}
      {cards.length === 0 && ideas.length > 0 && (
        <section className="grid gap-4" aria-labelledby="ideas-h">
          <h2 id="ideas-h" className="text-xl font-semibold">{t("sl.ideas")}</h2>
          <ul className={peopleGrid(v.isMember)}>
            {ideas.map((c) => <ProfileCard key={c.id} card={c} isMember={v.isMember} saved={false} guna={gunas.get(c.id)} />)}
          </ul>
        </section>
      )}

      {cards.length > 0 && <NoteFilter viewer={v.id} ids={cards.map((c) => c.id)} listId="saved-list" s={noteS} />}
      {cards.length > 0 && (
        <section aria-labelledby="saved-h">
        <h2 id="saved-h" className="sr-only">{t("p.saved")}</h2>
        <ul id="saved-list" className={peopleGrid(v.isMember)}>
          {cards.map((c) => (
            <ProfileCard key={c.id} card={c} isMember={v.isMember} saved ask={v.isMember} guna={gunas.get(c.id)} after={<>
              <FamilyAnswers t={t} votes={votes.get(c.id)} className="py-1.5" />
              <NoteTags viewer={v.id} id={c.id} s={noteS} />
            </>} />
          ))}
        </ul>
        </section>
      )}
      <AwayNote people={away} t={t} />
      {cards.length > 0 && <FamilyPanel t={t} lang={lang} link={famLink} voters={voters} />}
      {!comparing && compare}
      {/* Non-members can only look here: one quiet way forward, not a button on every card. */}
      {cards.length > 0 && !v.isMember && (
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3 bg-rose-soft border-rose/20">
          <p className="flex items-center gap-2 text-sm font-semibold"><Send size={16} className="text-rose shrink-0" aria-hidden="true" />{t("sl.nudge")}</p>
          <Link href="/membership" className="btn btn-primary btn-sm">{t("me.become")}</Link>
        </div>
      )}
      {cards.length > 0 && ideas.length > 0 && (
        <section className="grid gap-4 pt-2" aria-labelledby="more-h">
          <h2 id="more-h" className="text-xl font-semibold">{t("sl.more")}</h2>
          <ul className={peopleGrid(v.isMember)}>
            {ideas.map((c) => <ProfileCard key={c.id} card={c} isMember={v.isMember} saved={false} guna={gunas.get(c.id)} />)}
          </ul>
        </section>
      )}
    </div>
  );
}
