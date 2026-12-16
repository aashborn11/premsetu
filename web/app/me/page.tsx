import type { Metadata } from "next";
import Link from "next/link";
import { getMyProfile, getPrefs, missingFields, myInterests, suggestions, type InterestRow } from "@/lib/data";
import { ProfileCard } from "@/components/profile-card";
import { requireViewer } from "@/lib/session";
import {
  answerInterestAction, hideProfileAction, submitForReviewAction, unhideProfileAction, withdrawInterestAction,
} from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "My PremSetu", robots: { index: false } };
export const dynamic = "force-dynamic";

function Person({ r, children }: { r: InterestRow; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <Avatar id={r.other_id} name={r.name} showPhoto={false} size={44} />
      <div className="grid min-w-0 flex-1">
        <Link href={`/p/${r.other_id}`} className="font-semibold text-ink">{r.name}, {r.age}</Link>
        {r.city && <span className="text-sm text-muted">{r.city}</span>}
      </div>
      {children}
    </li>
  );
}

export default async function MePage({ searchParams }: { searchParams: Promise<{ paid?: string; blocked?: string }> }) {
  const [{ paid, blocked }, v] = await Promise.all([searchParams, requireViewer()]);
  const [p, ints, prefs] = await Promise.all([getMyProfile(v.id), myInterests(v.id), getPrefs(v.id)]);
  const suggested = prefs ? await suggestions(v, prefs) : [];
  if (!p) {
    return (
      <div className="container-narrow py-12">
        <p className="notice notice-warn">Your account has no profile. <Link href="/contact">Contact us</Link> and we will sort it out.</p>
      </div>
    );
  }
  const missing = missingFields(p);
  const TOTAL_FIELDS = 9;
  const percent = Math.round(((TOTAL_FIELDS - missing.length) / TOTAL_FIELDS) * 100);

  const status = {
    draft: missing.length
      ? { badge: "badge-muted", text: "Not live yet", body: `Add ${missing.join(", ").toLowerCase()} to send your profile for review.` }
      : { badge: "badge-warn", text: "Ready to send", body: "Your profile is complete. Send it to our team for a check." },
    pending_review: { badge: "badge-warn", text: "Being checked", body: "Our team is reading your profile. This usually takes less than a day." },
    approved: { badge: "badge-ok", text: "Live", body: "Members can find your profile." },
    hidden: { badge: "badge-muted", text: "Hidden", body: "Nobody can find your profile until you show it again." },
  }[p.status];

  return (
    <div className="container-page py-10 grid gap-8">
      <h1 className="text-3xl font-semibold">Namaste, {p.full_name.split(" ")[0]}</h1>
      {paid && p.is_member && (
        <p className="notice notice-ok" role="status">
          Payment received. You are now a member: full profiles, photos and interest are open to you.{" "}
          <Link href="/browse" className="font-semibold">Start browsing</Link>
        </p>
      )}
      {blocked && (
        <p className="notice notice-ok" role="status">
          Blocked. You will not see each other again. To undo this, go to <Link href="/me/account">Account and privacy</Link>.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] items-start">
        <div className="grid gap-6">
          <section className="card p-6 grid gap-4" aria-labelledby="profile-h">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={64} version={p.updated_at} />
              <div className="grid gap-1 flex-1 min-w-[8rem]">
                <h2 id="profile-h" className="font-semibold text-lg">Your profile</h2>
                <span className={`badge ${status.badge} justify-self-start`}>{status.text}</span>
              </div>
              <div className="flex gap-2 w-full sm:w-auto [&>a]:flex-1 sm:[&>a]:flex-none">
                <Link href="/me/edit" className="btn btn-secondary">Edit</Link>
                <Link href={`/p/${p.id}`} className="btn btn-quiet">View</Link>
              </div>
            </div>
            <p className="text-muted">{status.body}</p>
            {p.status === "draft" && (
              <div className="grid gap-1">
                <div className="flex justify-between text-sm"><span>Profile complete</span><span className="font-semibold">{percent}%</span></div>
                <div className="h-2 rounded-full bg-sunken overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile complete">
                  <div className="h-full bg-rose rounded-full" style={{ width: `${percent}%` }} />
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {p.status === "draft" && missing.length === 0 && (
                <form action={submitForReviewAction}><SubmitButton pending="Sending…">Send for review</SubmitButton></form>
              )}
              {p.status === "draft" && missing.length > 0 && (
                <Link href="/me/edit" className="btn btn-primary">Complete your profile</Link>
              )}
              {(p.status === "approved" || p.status === "pending_review") && (
                <form action={hideProfileAction}><SubmitButton className="btn btn-secondary" pending="Hiding…">Hide my profile</SubmitButton></form>
              )}
              {p.status === "hidden" && (
                <form action={unhideProfileAction}><SubmitButton pending="Sending…">Show my profile again</SubmitButton></form>
              )}
            </div>
          </section>

          <section className="card p-6 grid gap-4" aria-labelledby="suggested-h">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="suggested-h" className="font-semibold text-lg">Suggested for you</h2>
              <Link href="/me/preferences" className="text-sm">{prefs ? "Change what you are looking for" : "Set preferences"}</Link>
            </div>
            {!prefs ? (
              <div className="grid gap-3 justify-items-start">
                <p className="text-muted">Tell us the age, religion and places you prefer, and we will suggest people here.</p>
                <Link href="/me/preferences" className="btn btn-secondary">Set what you are looking for</Link>
              </div>
            ) : suggested.length === 0 ? (
              <p className="text-muted">
                Nobody new fits all your preferences right now. Try a wider age range or more states, or{" "}
                <Link href="/browse">browse everyone</Link>.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {suggested.map((c) => <ProfileCard key={c.id} card={c} isMember={v.isMember} />)}
              </ul>
            )}
          </section>

          <section className="card p-6 grid gap-1" aria-labelledby="matches-h">
            <h2 id="matches-h" className="font-semibold text-lg">Matches</h2>
            {ints.matches.length === 0 ? (
              <p className="text-muted">When someone accepts your interest, or you accept theirs, they appear here with their phone number.</p>
            ) : (
              <ul className="divide-y divide-line">
                {ints.matches.map((r) => (
                  <Person key={r.id} r={r}>
                    <Link href={`/p/${r.other_id}`} className="btn btn-secondary">See number</Link>
                  </Person>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6 grid gap-1" aria-labelledby="received-h">
            <h2 id="received-h" className="font-semibold text-lg">Interest you received</h2>
            {ints.received.length === 0 ? (
              <p className="text-muted">Nobody yet. A complete profile with a clear photo gets more interest.</p>
            ) : (
              <ul className="divide-y divide-line">
                {ints.received.map((r) => (
                  <Person key={r.id} r={r}>
                    <form action={answerInterestAction} className="flex gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <SubmitButton name="answer" value="accept">Accept</SubmitButton>
                      <SubmitButton name="answer" value="decline" className="btn btn-secondary">Decline</SubmitButton>
                    </form>
                  </Person>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6 grid gap-1" aria-labelledby="sent-h">
            <h2 id="sent-h" className="font-semibold text-lg">Interest you sent</h2>
            {ints.sent.length === 0 ? (
              <p className="text-muted">{v.isMember ? <>None yet. <Link href="/browse">Browse profiles</Link></> : "Members can send interest to anyone they like."}</p>
            ) : (
              <ul className="divide-y divide-line">
                {ints.sent.map((r) => (
                  <Person key={r.id} r={r}>
                    {r.status === "pending" ? (
                      <form action={withdrawInterestAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <span className="badge badge-warn mr-2">Waiting</span>
                        <SubmitButton className="btn btn-quiet" pending="…">Withdraw</SubmitButton>
                      </form>
                    ) : (
                      <span className="badge badge-muted">Declined</span>
                    )}
                  </Person>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="grid gap-4">
          <div className="card p-5 grid gap-3">
            <h2 className="font-semibold">Membership</h2>
            {p.is_member ? (
              <>
                <span className="badge badge-ok justify-self-start">Member</span>
                <p className="text-muted text-sm">
                  Since {new Date(p.member_since!).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}. Membership never expires.
                </p>
              </>
            ) : (
              <>
                <p className="text-muted">See full profiles and photos, and send interest. ₹499 once.</p>
                <Link href="/membership" className="btn btn-primary">Become a member</Link>
              </>
            )}
          </div>
          <div className="card p-5 grid gap-2 text-sm">
            <h2 className="font-semibold text-base">Account</h2>
            <p className="text-muted">{v.email}</p>
            <Link href="/me/saved">Your shortlist</Link>
            <Link href="/me/account">Account and privacy</Link>
            <Link href="/safety">Safety tips</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
