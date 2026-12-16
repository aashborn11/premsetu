import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Phone } from "lucide-react";
import { z } from "zod";
import { viewProfile } from "@/lib/data";
import { DIETS, FAMILY, heightLabel, incomeLabel, label, managedLabel, MANGLIK, MARITAL, phoneLabel } from "@/lib/fields";
import { currentViewer } from "@/lib/session";
import { answerInterestAction, sendInterestAction, withdrawInterestAction } from "@/app/actions";
import { SaveButton } from "@/components/save-button";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";
import { ProfileSafety } from "./profile-safety";

export const metadata: Metadata = { title: "Profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ProfilePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ refused?: string }>;
}) {
  const [{ id }, { refused }] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) notFound();
  const viewer = await currentViewer();
  const view = await viewProfile(viewer, id);
  if (!view) notFound();

  if (view.kind === "card") {
    const c = view.card;
    return (
      <div className="container-narrow py-12 grid gap-6">
        <div className="card p-6 flex gap-5 items-center">
          <Avatar id={c.id} name={c.name} showPhoto={false} size={88} />
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold">{c.name}, {c.age}</h1>
            <p className="text-muted">{[c.city, c.state].filter(Boolean).join(", ")}</p>
            <p>{[c.religion, c.profession].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        {viewer?.seeking && viewer.seeking === c.gender && (
          <div className="flex"><SaveButton id={c.id} saved={view.saved} /></div>
        )}
        <div className="card p-6 grid gap-3">
          <h2 className="font-semibold flex gap-2 items-center"><Lock size={18} aria-hidden="true" /> The full profile is for members</h2>
          <p className="text-muted">Members see the photo, family details, education, height and more, and can send interest.</p>
          <div className="flex flex-wrap gap-3">
            {viewer ? (
              <Link href="/membership" className="btn btn-primary">Become a member for ₹499</Link>
            ) : (
              <>
                <Link href="/register" className="btn btn-primary">Create free profile</Link>
                <Link href={`/login?next=/p/${c.id}`} className="btn btn-secondary">Log in</Link>
              </>
            )}
          </div>
        </div>
        {viewer?.hasProfile && viewer.id !== c.id && <ProfileSafety id={c.id} first={c.name} />}
      </div>
    );
  }

  const { profile: p, phone, interest, interestId, saved } = view;
  const first = p.full_name.split(" ")[0];
  const own = viewer?.id === p.id;
  const facts: [string, string | null][] = [
    ["Age", `${p.age}`],
    ["Lives in", [p.city, p.state].filter(Boolean).join(", ") || null],
    ["Religion", [p.religion, p.community].filter(Boolean).join(", ") || null],
    ["Mother tongue", p.mother_tongue],
    ["Marital status", label(MARITAL, p.marital_status)],
    ["Height", heightLabel(p.height_cm)],
    ["Education", p.education],
    ["Work", p.profession],
    ["Income", incomeLabel(p.annual_income_lakh)],
    ["Diet", label(DIETS, p.diet)],
    ["Family", label(FAMILY, p.family_type)],
    ["Manglik", label(MANGLIK, p.manglik)],
  ];

  return (
    <div className="container-page py-10 grid gap-8 lg:grid-cols-[1fr_22rem] items-start">
      <article className="grid gap-6">
        {refused && interest === "none" && (
          <p className="notice notice-warn" role="alert">
            That interest could not be sent. You can send up to 20 a day, so please try again tomorrow.
          </p>
        )}
        {own && (
          <p className="notice notice-info">
            This is your profile as members see it. <Link href="/me/edit" className="font-semibold">Edit it</Link>
          </p>
        )}
        <div className="card p-6 grid gap-5 sm:grid-cols-[auto_1fr] items-center">
          <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={140} rounded="card" version={p.updated_at} />
          <div className="grid gap-1">
            <h1 className="text-3xl font-semibold">{p.full_name}</h1>
            <p className="text-lg text-muted">{p.age} · {[p.city, p.state].filter(Boolean).join(", ")}</p>
            <p>{[p.profession, p.education].filter(Boolean).join(" · ")}</p>
            {managedLabel(p.managed_by, p.gender) && <p className="text-sm text-muted">{managedLabel(p.managed_by, p.gender)}</p>}
          </div>
        </div>
        {p.about && (
          <section className="card p-6 grid gap-2" aria-labelledby="about">
            <h2 id="about" className="font-semibold text-lg">About</h2>
            <p className="whitespace-pre-line">{p.about}</p>
          </section>
        )}
        <section className="card p-6 grid gap-3" aria-labelledby="details">
          <h2 id="details" className="font-semibold text-lg">Details</h2>
          <dl className="facts">
            {facts.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="contents"><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </section>
      </article>

      {!own && (
        <aside className="grid gap-4 lg:sticky lg:top-24">
          <div className="card p-5 grid gap-3">
            {interest === "matched" ? (
              <>
                <p className="badge badge-ok justify-self-start">You are a match</p>
                <p>You both said yes. Call or message to introduce your families.</p>
                {phone ? (
                  <a href={`tel:${phone}`} className="btn btn-primary"><Phone size={18} aria-hidden="true" /> {phoneLabel(phone)}</a>
                ) : (
                  <p className="text-muted">Their phone number shows here when you are a member.</p>
                )}
              </>
            ) : interest === "sent" ? (
              <>
                <p className="badge badge-warn justify-self-start">Interest sent</p>
                <p className="text-muted">We will tell you on My PremSetu when {p.full_name.split(" ")[0]} answers.</p>
                <form action={withdrawInterestAction}>
                  <input type="hidden" name="id" value={interestId ?? ""} />
                  <SubmitButton className="btn btn-quiet" pending="Withdrawing…">Withdraw interest</SubmitButton>
                </form>
              </>
            ) : interest === "received" ? (
              <>
                <p className="font-semibold">{p.full_name.split(" ")[0]} is interested in you</p>
                <p className="text-muted">If you accept, you will both see each other&apos;s phone number.</p>
                <form action={answerInterestAction} className="flex gap-2">
                  <input type="hidden" name="id" value={interestId ?? ""} />
                  <SubmitButton name="answer" value="accept">Accept</SubmitButton>
                  <SubmitButton name="answer" value="decline" className="btn btn-secondary">Decline</SubmitButton>
                </form>
              </>
            ) : interest === "declined" ? (
              <p className="text-muted">This interest was declined.</p>
            ) : viewer?.isMember ? (
              <>
                <p className="text-muted">Like this profile? Send interest. If {p.full_name.split(" ")[0]} accepts, you will both see each other&apos;s number.</p>
                <form action={sendInterestAction}>
                  <input type="hidden" name="to" value={p.id} />
                  <SubmitButton className="btn btn-primary w-full" pending="Sending…">Send interest</SubmitButton>
                </form>
              </>
            ) : (
              <Link href="/membership" className="btn btn-primary">Become a member to send interest</Link>
            )}
          </div>
          {viewer?.seeking === p.gender && <SaveButton id={p.id} saved={saved} className="btn btn-secondary w-full" />}
          <ProfileSafety id={p.id} first={first!} />
        </aside>
      )}
    </div>
  );
}
