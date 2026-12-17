import type { Metadata } from "next";
import Link from "next/link";
import { getMyProfile, getPrefs, missingFields, myInterests, suggestions, type InterestRow } from "@/lib/data";
import { SuggestionCard } from "@/components/suggestion-card";
import { requireViewer } from "@/lib/session";
import {
  answerInterestAction, hideProfileAction, submitForReviewAction, unhideProfileAction, withdrawInterestAction,
} from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState } from "@/components/empty-state";
import { HeartHandshake, Inbox, Send, SlidersHorizontal, Sparkles } from "lucide-react";
import { getLang, getT } from "@/lib/i18n";
import { listText, type T } from "@/lib/i18n-dict";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("me.title"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

function Person({ r, children }: { r: InterestRow; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <Avatar id={r.other_id} name={r.name} showPhoto={false} size={44} />
      <div className="grid min-w-0 flex-1">
        <Link href={`/p/${r.other_id}`} className="font-semibold text-ink">{r.name}, {r.age}</Link>
        {r.city && <span className="text-sm text-muted">{r.city}</span>}
        {r.note && <blockquote className="quote mt-1">{r.note}</blockquote>}
      </div>
      {children}
    </li>
  );
}

export default async function MePage({ searchParams }: { searchParams: Promise<{ paid?: string; blocked?: string }> }) {
  const [{ paid, blocked }, v] = await Promise.all([searchParams, requireViewer()]);
  const [p, ints, prefs] = await Promise.all([getMyProfile(v.id), myInterests(v.id), getPrefs(v.id)]);
  const suggested = prefs ? await suggestions(v, prefs) : [];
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

  return (
    <div className="container-page py-10 grid gap-8">
      <h1 className="text-3xl font-semibold">{t("me.hello", { name: p.full_name.split(" ")[0]! })}</h1>
      {paid && p.is_member && (
        <p className="notice notice-ok" role="status">
          {t("me.paid")}{" "}
          <Link href="/browse" className="font-semibold">{t("me.startBrowsing")}</Link>
        </p>
      )}
      {blocked && (
        <p className="notice notice-ok" role="status">
          {t("me.blockedA")} <Link href="/me/account">{t("me.account")}</Link>.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] items-start">
        <div className="grid gap-6">
          <section className="card p-6 grid gap-4" aria-labelledby="profile-h">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={64} version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
              <div className="grid gap-1 flex-1 min-w-[8rem]">
                <h2 id="profile-h" className="font-semibold text-lg">{t("me.yourProfile")}</h2>
                <span className={`badge ${status.badge} justify-self-start`}>{status.text}</span>
              </div>
              <div className="flex gap-2 w-full sm:w-auto [&>a]:flex-1 sm:[&>a]:flex-none">
                <Link href="/me/edit" className="btn btn-secondary">{t("me.edit")}</Link>
                <Link href={`/p/${p.id}`} className="btn btn-quiet">{t("me.view")}</Link>
              </div>
            </div>
            <p className="text-muted">{status.body}</p>
            {p.status === "draft" && (
              <div className="grid gap-1">
                <div className="flex justify-between text-sm"><span>{t("me.complete")}</span><span className="font-semibold">{percent}%</span></div>
                <div className="h-2 rounded-full bg-sunken overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={t("me.complete")}>
                  <div className="h-full bg-rose rounded-full" style={{ width: `${percent}%` }} />
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {p.status === "draft" && missing.length === 0 && (
                <form action={submitForReviewAction}><SubmitButton pending={t("common.sending")}>{t("me.send")}</SubmitButton></form>
              )}
              {p.status === "draft" && missing.length > 0 && (
                <Link href="/me/edit" className="btn btn-primary">{t("me.completeCta")}</Link>
              )}
              {(p.status === "approved" || p.status === "pending_review") && (
                <form action={hideProfileAction}><SubmitButton className="btn btn-secondary" pending={t("me.hiding")}>{t("me.hide")}</SubmitButton></form>
              )}
              {p.status === "hidden" && (
                <form action={unhideProfileAction}><SubmitButton pending={t("common.sending")}>{t("me.show")}</SubmitButton></form>
              )}
            </div>
          </section>

          <section className="card p-6 grid gap-4" aria-labelledby="suggested-h">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="suggested-h" className="font-semibold text-lg">{t("me.suggested")}</h2>
              <Link href="/me/preferences" className="text-sm">{prefs ? t("me.changePrefs") : t("me.setPrefs")}</Link>
            </div>
            {!prefs ? (
              <EmptyState icon={SlidersHorizontal} title={t("empty.prefsTitle")}
                actions={<Link href="/me/preferences" className="btn btn-secondary">{t("me.prefsCta")}</Link>}>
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
              <ul className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                {suggested.map((c) => <SuggestionCard key={c.id} card={c} isMember={v.isMember} />)}
              </ul>
            )}
          </section>

          <section className="card p-6 grid gap-1" aria-labelledby="matches-h">
            <h2 id="matches-h" className="font-semibold text-lg">{t("me.matches")}</h2>
            {ints.matches.length === 0 ? (
              <EmptyState icon={HeartHandshake} title={t("empty.matchesTitle")}
                actions={ints.received.length > 0
                  ? <a href="#received-h" className="btn btn-secondary">{ints.received.length === 1 ? t("empty.answerOne") : t("empty.answerN", { n: ints.received.length })}</a>
                  : null}>
                {t("me.matchesNone")}
              </EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {ints.matches.map((r) => (
                  <Person key={r.id} r={r}>
                    <Link href={`/p/${r.other_id}`} className="btn btn-secondary">{t("me.seeNumber")}</Link>
                  </Person>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6 grid gap-1" aria-labelledby="received-h">
            <h2 id="received-h" className="font-semibold text-lg">{t("me.received")}</h2>
            {ints.received.length === 0 ? (
              <EmptyState icon={Inbox} title={t("empty.receivedTitle")} actions={receivedHint.action}>
                {receivedHint.body}
              </EmptyState>
            ) : (
              <ul className="divide-y divide-line">
                {ints.received.map((r) => (
                  <Person key={r.id} r={r}>
                    <form action={answerInterestAction} className="flex gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <SubmitButton name="answer" value="accept">{t("common.accept")}</SubmitButton>
                      <SubmitButton name="answer" value="decline" className="btn btn-secondary">{t("common.decline")}</SubmitButton>
                    </form>
                  </Person>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6 grid gap-1" aria-labelledby="sent-h">
            <h2 id="sent-h" className="font-semibold text-lg">{t("me.sent")}</h2>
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
                  <Person key={r.id} r={r}>
                    {r.status === "pending" ? (
                      <form action={withdrawInterestAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <span className="badge badge-warn mr-2">{t("me.waiting")}</span>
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
        </div>

        <aside className="grid gap-4">
          <div className="card p-5 grid gap-3">
            <h2 className="font-semibold">{t("me.membership")}</h2>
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
          <div className="card p-5 grid gap-2 text-sm">
            <h2 className="font-semibold text-base">{t("me.accountBox")}</h2>
            <p className="text-muted">{v.email}</p>
            <Link href="/me/saved">{t("me.shortlist")}</Link>
            <Link href="/me/account">{t("me.account")}</Link>
            <Link href="/safety">{t("me.safety")}</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
