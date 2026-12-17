import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Phone } from "lucide-react";
import { z } from "zod";
import { viewProfile, extraPhotos } from "@/lib/data";
import { phoneLabel } from "@/lib/fields";
import { getT } from "@/lib/i18n";
import { heightText, incomeText, managedText, optLabel, relLabel } from "@/lib/i18n-dict";
import { currentViewer } from "@/lib/session";
import { answerInterestAction, sendInterestAction, withdrawInterestAction } from "@/app/actions";
import { SaveButton } from "@/components/save-button";
import { PhotoStrip } from "@/components/photo-strip";
import { ActiveBadge } from "@/components/active-badge";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";
import { ProfileSafety } from "./profile-safety";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("p.title"), robots: { index: false } };
}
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
  const t = await getT();

  if (view.kind === "card") {
    const c = view.card;
    return (
      <div className="container-narrow py-12 grid gap-6">
        <div className="card p-6 flex gap-5 items-center">
          <Avatar id={c.id} name={c.name} showPhoto={false} size={88} />
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold">{c.name}, {c.age}</h1>
            <p className="text-muted">{[c.city, c.state].filter(Boolean).join(", ")}</p>
            <p>{[relLabel(t, c.religion), c.profession].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        {viewer?.seeking && viewer.seeking === c.gender && (
          <div className="flex"><SaveButton id={c.id} saved={view.saved} /></div>
        )}
        <div className="card p-6 grid gap-3">
          <h2 className="font-semibold flex gap-2 items-center"><Lock size={18} aria-hidden="true" /> {t("p.fullFor")}</h2>
          <p className="text-muted">{t("p.fullForBody")}</p>
          <div className="flex flex-wrap gap-3">
            {viewer ? (
              <Link href="/membership" className="btn btn-primary">{t("p.become499")}</Link>
            ) : (
              <>
                <Link href="/register" className="btn btn-primary">{t("p.create")}</Link>
                <Link href={`/login?next=/p/${c.id}`} className="btn btn-secondary">{t("p.login")}</Link>
              </>
            )}
          </div>
        </div>
        {viewer?.hasProfile && viewer.id !== c.id && <ProfileSafety id={c.id} first={c.name} />}
      </div>
    );
  }

  const { profile: p, phone, interest, interestId, note, saved } = view;
  const first = p.full_name.split(" ")[0];
  const own = viewer?.id === p.id;
  const extras = viewer && p.photo_path && p.photo_ok ? await extraPhotos(viewer.id, p.id) : [];
  const facts: [string, string | null][] = [
    [t("p.age"), `${p.age}`],
    [t("p.lives"), [p.city, p.state].filter(Boolean).join(", ") || null],
    [t("p.religion"), [relLabel(t, p.religion), p.community].filter(Boolean).join(", ") || null],
    [t("p.tongue"), p.mother_tongue],
    [t("p.marital"), optLabel(t, p.marital_status)],
    [t("p.height"), heightText(t, p.height_cm)],
    [t("p.education"), p.education],
    [t("p.work"), p.profession],
    [t("p.income"), incomeText(t, p.annual_income_lakh)],
    [t("p.diet"), optLabel(t, p.diet)],
    [t("p.family"), optLabel(t, p.family_type)],
    [t("p.manglik"), optLabel(t, p.manglik)],
  ];

  return (
    <div className="container-page py-10 grid gap-8 lg:grid-cols-[1fr_22rem] items-start">
      <article className="grid gap-6">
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
        <div className="card p-6 grid gap-5 sm:grid-cols-[auto_1fr] items-center">
          <div className="grid gap-1.5 justify-items-center">
            <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path && p.photo_ok} size={140} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />
            {p.photo_path && !p.photo_ok && <span className="badge badge-muted"><Lock size={12} aria-hidden="true" />{t("sc.photoMatches")}</span>}
          </div>
          <div className="grid gap-1">
            <h1 className="text-3xl font-semibold">{p.full_name}</h1>
            <p className="text-lg text-muted">{p.age} · {[p.city, p.state].filter(Boolean).join(", ")}</p>
            <p>{[p.profession, p.education].filter(Boolean).join(" · ")}</p>
            {managedText(t, p.managed_by, p.gender) && <p className="text-sm text-muted">{managedText(t, p.managed_by, p.gender)}</p>}
            {!own && <ActiveBadge days={p.active_days} t={t} />}
          </div>
        </div>
        {extras.length > 0 && (
          <section className="card p-6 grid gap-3" aria-labelledby="more-photos">
            <h2 id="more-photos" className="font-semibold text-lg">{t("p.morePhotos")}</h2>
            <PhotoStrip profileId={p.id} ids={extras} size={120} label={(n) => t("p.photoN", { n, name: p.full_name })} />
          </section>
        )}
        {p.about && (
          <section className="card p-6 grid gap-2" aria-labelledby="about">
            <h2 id="about" className="font-semibold text-lg">{t("p.about")}</h2>
            <p className="whitespace-pre-line">{p.about}</p>
          </section>
        )}
        <section className="card p-6 grid gap-3" aria-labelledby="details">
          <h2 id="details" className="font-semibold text-lg">{t("p.details")}</h2>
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
                <p className="badge badge-ok justify-self-start">{t("p.match")}</p>
                <p>{t("p.matchBody")}</p>
                {phone ? (
                  <a href={`tel:${phone}`} className="btn btn-primary"><Phone size={18} aria-hidden="true" /> {phoneLabel(phone)}</a>
                ) : (
                  <p className="text-muted">{t("p.phoneLater")}</p>
                )}
              </>
            ) : interest === "sent" ? (
              <>
                <p className="badge badge-warn justify-self-start">{t("p.sentBadge")}</p>
                <p className="text-muted">{t("p.sentBody", { name: first! })}</p>
                {note && <blockquote className="quote"><span className="sr-only">{t("p.yourNote")}: </span>{note}</blockquote>}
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
                <form action={answerInterestAction} className="flex gap-2">
                  <input type="hidden" name="id" value={interestId ?? ""} />
                  <SubmitButton name="answer" value="accept">{t("common.accept")}</SubmitButton>
                  <SubmitButton name="answer" value="decline" className="btn btn-secondary">{t("common.decline")}</SubmitButton>
                </form>
              </>
            ) : interest === "declined" ? (
              <p className="text-muted">{t("p.declined")}</p>
            ) : viewer?.isMember ? (
              <>
                <p className="text-muted">{t("p.like", { name: first! })}</p>
                <form action={sendInterestAction} className="grid gap-3">
                  <input type="hidden" name="to" value={p.id} />
                  <div className="field">
                    <label htmlFor="note">{t("p.noteLabel")}</label>
                    <textarea id="note" name="note" className="input min-h-20" maxLength={300} placeholder={t("p.notePh")} />
                    <p className="hint">{t("p.noteHint")}</p>
                  </div>
                  <SubmitButton className="btn btn-primary w-full" pending={t("common.sending")}>{t("p.sendInterest")}</SubmitButton>
                </form>
              </>
            ) : (
              <Link href="/membership" className="btn btn-primary">{t("p.becomeToSend")}</Link>
            )}
          </div>
          {viewer?.seeking === p.gender && <SaveButton id={p.id} saved={saved} className="btn btn-secondary w-full" />}
          <ProfileSafety id={p.id} first={first!} />
        </aside>
      )}
    </div>
  );
}
