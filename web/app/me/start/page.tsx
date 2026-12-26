import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, MessageSquareQuote } from "lucide-react";
import { submitForReviewAction } from "@/app/actions";
import { PhotoForm } from "@/app/me/edit/photo-form";
import { Avatar } from "@/components/avatar";
import { ProfileSheet, sheetRows } from "@/components/profile-sheet";
import { SubmitButton } from "@/components/submit-button";
import { aboutDraft } from "@/lib/about-draft";
import { getMyProfile, missingFields } from "@/lib/data";
import { rupees, stateOptions } from "@/lib/fields";
import { getLang, getT } from "@/lib/i18n";
import { listText, pickPrefix, type Key } from "@/lib/i18n-dict";
import { START_KEYS, START_PREFIXES } from "@/lib/i18n-keys";
import { pricePaise } from "@/lib/plans";
import { requireViewer } from "@/lib/session";
import { isStep, nextStep, prevStep, profileValues, resumeAt, stepOf, STEPS } from "@/lib/start-steps";
import { TONGUES, tongueText } from "@/lib/tongues";
import { CITY_NAMES, CITY_STATES, cityText, shownValues, WORK_NAMES, workText } from "@/lib/words";
import { StepForm } from "./step-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("gs.title"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

// The ones most families say, first; the rest are suggested while typing.
const COMMON_TONGUES = ["Hindi", "Bengali", "Marathi", "Telugu", "Tamil", "Gujarati", "Urdu", "Kannada", "Odia", "Malayalam", "Punjabi"];
const COMMON_WORK = ["Software engineer", "Teacher", "Government employee", "Business owner", "Doctor", "Bank officer", "Accountant", "Nurse", "Shop owner", "Farmer", "Student", "Not working"];

/** The first profile, one question to a screen. For a profile that is not live yet; after that there is the editor. */
export default async function StartPage({ searchParams }: { searchParams: Promise<{ s?: string; then?: string; welcome?: string }> }) {
  const [{ s, then, welcome }, v] = await Promise.all([searchParams, requireViewer("/me/start")]);
  const p = await getMyProfile(v.id);
  if (!p) redirect("/me");
  if (p.status !== "draft") redirect("/me/edit");
  const [t, lang] = [await getT(), await getLang()];
  const missing = missingFields(p);
  const step = s === "done" || isStep(s) ? s : resumeAt(missing);
  const self = p.managed_by === "self";
  const name = p.full_name.trim().split(/\s+/)[0] ?? "";

  if (step === "done") {
    const first = missing[0];
    return (
      <div className="bg-glow" data-builder="done">
        <div className="container-page grid max-w-5xl gap-8 pt-6 pb-12 md:pt-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
          <div className="grid content-start gap-5">
            <div className="grid gap-1.5">
              <h1 className="text-[2.1rem] md:text-5xl">{t(first ? "gs.almost" : "gs.done")}</h1>
              <p className="text-muted">{t(first ? "gs.almostLead" : "gs.doneLead")}</p>
            </div>
            <ProfileSheet p={p} t={t} lang={lang} edit />
          </div>
          <aside className="card grid content-start gap-5 self-start p-6 lg:sticky lg:top-24" aria-labelledby="next-h">
            {first ? <>
              <h2 id="next-h" className="text-lg">{t("ed.todoLeft")}</h2>
              <p className="first-letter:uppercase">{listText(t, missing)}</p>
              <Link href={`/me/start?s=${stepOf(first)}`} className="btn btn-primary btn-lg">{t("gs.fill")}<ArrowRight size={18} aria-hidden="true" /></Link>
              <Link href="/me" className="btn btn-quiet">{t("gs.later")}</Link>
            </> : <>
              <h2 id="next-h" className="text-lg">{t("gs.nextT")}</h2>
              <ol className="grid gap-3">
                {([...(v.isRegistered ? [] : [t("gs.next1", { price: rupees(pricePaise("registration")) })]), t("gs.next2"), t("gs.next3")]).map((x, i) => (
                  <li key={x} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2"><span className="font-display text-xl leading-tight text-saffron-ink" aria-hidden="true">{i + 1}</span><span>{x}</span></li>
                ))}
              </ol>
              {v.isRegistered
                ? <form action={submitForReviewAction} className="grid"><input type="hidden" name="then" value="me" /><SubmitButton className="btn btn-primary btn-lg" pending={t("common.sending")}>{t("me.send")}</SubmitButton></form>
                : <Link href="/membership#registration" className="btn btn-primary btn-lg btn-wrap">{t("me.regNeeded", { price: rupees(pricePaise("registration")) })}</Link>}
              <div className="grid justify-items-start gap-1">
                {!p.prompts?.length && <Link href="/me/edit#prompts-h" className="btn btn-quiet px-0 hover:bg-transparent hover:underline"><MessageSquareQuote size={17} aria-hidden="true" />{t("gs.words")}</Link>}
                <Link href={`/p/${p.id}`} className="btn btn-quiet px-0 hover:bg-transparent hover:underline"><Eye size={17} aria-hidden="true" />{t("gs.look")}</Link>
              </div>
            </>}
          </aside>
        </div>
      </div>
    );
  }

  const n = STEPS.indexOf(step);
  const back = then === "done";
  const prev = prevStep(step);
  const skip = `/me/start?s=${back ? "done" : nextStep(step)}`;
  const strings = pickPrefix(lang, START_PREFIXES, START_KEYS);
  const key = (k: string) => (`gs.${k}${self ? "" : p.gender === "female" && (k === "home" || k === "work") ? "ForF" : "For"}`) as Key;
  const lead = step === "habits" ? t("gs.habitsLead") : step === "about" ? t("gs.aboutLead") : step === "photo" ? t("gs.photoLead") : null;
  const facts = sheetRows(p, t, lang).filter((r) => r.value && (r.key === "gs.lives" || r.key === "p.work" || r.key === "p.religion")).map((r) => r.value);

  return (
    <div className="bg-glow" data-builder={step}>
      <div className="container-page grid max-w-5xl gap-10 pt-4 pb-6 md:pt-8 md:pb-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-16">
        <div className="grid min-w-0 content-start gap-6">
          <div className="grid gap-3">
            <div className="flex min-h-11 items-center justify-between gap-3">
              {back || prev
                ? <Link href={`/me/start?s=${back ? "done" : prev}`} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold no-underline hover:underline"><ArrowLeft size={18} aria-hidden="true" />{t("gs.back")}</Link>
                : <span className="text-sm font-semibold text-muted">{t("gs.of", { n: n + 1, total: STEPS.length })}</span>}
              {(back || prev) && <span className="text-sm font-semibold text-muted">{t("gs.of", { n: n + 1, total: STEPS.length })}</span>}
              <Link href="/me" className="-mr-2 inline-flex min-h-11 items-center px-2 text-sm font-semibold no-underline hover:underline">{t("gs.later")}</Link>
            </div>
            <div className="grid grid-cols-8 gap-1.5" role="progressbar" aria-label={t("gs.progress")} aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={n}>
              {STEPS.map((x, i) => <span key={x} className={`h-1.5 rounded-full ${i < n ? "bg-rose" : i === n ? "bg-saffron" : "bg-line"}`} />)}
            </div>
          </div>

          {/* On a phone the card so far is one line: whose profile this is, and how it fills up. */}
          <div className="flex items-center gap-3 lg:hidden">
            <Avatar id={p.id} name={p.full_name} showPhoto={!!p.photo_path} size={44} version={p.updated_at} alt="" />
            <p className="min-w-0 leading-snug"><span className="font-bold">{name}, {p.age}</span>{facts.length > 0 && <span className="block truncate text-sm text-muted">{facts.join(" · ")}</span>}</p>
          </div>

          <div key={step} className="grid gap-6 animate-rise">
            <div className="grid gap-2">
              {welcome && step === "body" && <p className="text-muted" role="status">{t("gs.welcome")}</p>}
              <h1 className="text-[2.1rem] leading-[1.15] md:text-5xl">{t(key(step), { name })}</h1>
              {lead && <p className="text-muted">{lead}</p>}
            </div>
            {step === "photo" ? (
              <>
                {p.photo_path && <Avatar id={p.id} name={p.full_name} showPhoto size={176} rounded="card" version={p.updated_at} alt={t("sc.photoOf", { name: p.full_name })} />}
                <PhotoForm hasPhoto={!!p.photo_path} strings={strings} />
                <p className="hint">{t("gs.photoWho")}</p>
                <div className="start-bar">
                  {p.photo_path
                    ? <Link href={skip} className="btn btn-primary btn-lg flex-1 sm:flex-none sm:min-w-44">{t("gs.next")}<ArrowRight size={18} aria-hidden="true" /></Link>
                    : <Link href={skip} className="btn btn-secondary flex-1 sm:flex-none">{t("gs.skip")}</Link>}
                </div>
              </>
            ) : (
              <StepForm step={step} v={shownValues(lang, profileValues(p), p.gender)} self={self} back={back} skip={skip} strings={strings}
                cities={step === "home" ? CITY_NAMES.map((c) => cityText(lang, c) ?? c) : []} states={step === "home" ? CITY_STATES : {}} stateList={step === "home" ? stateOptions(lang) : []}
                tongues={step === "faith" ? [...COMMON_TONGUES, ...TONGUES.filter((x) => !COMMON_TONGUES.includes(x))].map((x) => ({ value: x, label: tongueText(lang, x) ?? x })) : []}
                jobs={step === "work" || step === "family" ? { all: WORK_NAMES.map((x) => workText(lang, x) ?? x), quick: COMMON_WORK.map((x) => ({ value: x, label: workText(lang, x) ?? x })) } : { all: [], quick: [] }}
                draft={step === "about" ? aboutDraft(lang, p) : ""} />
            )}
          </div>
        </div>

        <aside className="hidden content-start gap-3 lg:grid lg:sticky lg:top-24 lg:self-start" aria-label={t(self ? "gs.soFar" : "gs.soFarFor", { name })}>
          <p className="font-semibold text-muted">{t(self ? "gs.soFar" : "gs.soFarFor", { name })}</p>
          <ProfileSheet p={p} t={t} lang={lang} />
        </aside>
      </div>
    </div>
  );
}
