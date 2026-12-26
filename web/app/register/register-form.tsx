"use client";

import { useActionState, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { registerAction, type FormState } from "@/app/actions";
import { MailSent } from "@/components/mail-sent";
import { SubmitButton } from "@/components/submit-button";
import { PasswordField } from "@/components/password-field";
import { useFormKey } from "@/components/use-form-key";
import { ageOn, MIN_AGE, MONTHS, PROFILE_FOR, type ProfileFor } from "@/lib/fields";
import type { Lang } from "@/lib/i18n-dict";
import { tr, type Strings } from "@/lib/i18n-client";
import type { REGISTER_KEYS } from "@/lib/i18n-keys";

type RK = (typeof REGISTER_KEYS)[number];

const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: thisYear - 18 - 1940 + 1 }, (_, i) => thisYear - 18 - i);

// Fields on step 1; a server error on one of them sends the person back there.
const STEP1 = new Set(["who", "gender", "seeking", "fullName", "dobDay", "dobMonth", "dobYear", "dob"]);

function Err({ s, k }: { s: FormState; k: string }) {
  const m = s.errors?.[k];
  return m ? <p id={`${k}-err`} className="error">{m}</p> : null;
}

export function RegisterForm({ lang, strings }: { lang: Lang; strings: Strings<RK> }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(registerAction, {});
  const formKey = useFormKey(s);
  const v = s.values ?? {};
  const inv = (k: string) => (s.errors?.[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});

  // Two short steps instead of one long page (like modern sign-ups). Without JavaScript both show as one form.
  const [step, setStep] = useState<1 | 2>(1);
  const [stepErr, setStepErr] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const one = useRef<HTMLDivElement>(null);
  // A new answer from the server with an error on step 1 (e.g. the legal age): show step 1 again.
  const [seen, setSeen] = useState(s);
  if (s !== seen) {
    setSeen(s);
    if (s.errors && Object.keys(s.errors).some((k) => STEP1.has(k))) setStep(1);
  }
  const go = (n: 1 | 2) => {
    setStep(n);
    setStepErr(false);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const next = () => {
    const bad = [...(one.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[required]") ?? [])].find((e) => !e.checkValidity());
    if (bad) { setStepErr(true); bad.focus(); return; }
    if (live.bad) { one.current?.querySelector<HTMLSelectElement>(live.bad === "err.date" ? "[name=dobDay]" : "[name=dobYear]")?.focus(); return; }
    go(2);
  };

  // Live checks on step 1, read from the form itself so a server reply (which remounts the form) can't leave them stale:
  // the name label follows who is filling it in, and the date of birth shows the age at once, or says straight away
  // that it is under the legal age, instead of after the person has filled in step 2.
  const [live, setLive] = useState<{ who: string; age: number | null; bad: RK | null }>({ who: v.who ?? "", age: null, bad: null });
  // "My son" already says a man, so the next question goes away (it stays without JavaScript, where the server fills it in).
  const known = Object.hasOwn(PROFILE_FOR, live.who) ? PROFILE_FOR[live.who as ProfileFor].gender : null;
  const readLive = (e: React.FormEvent<HTMLFormElement>) => {
    const f = e.currentTarget.elements;
    const val = (n: string) => (f.namedItem(n) as HTMLInputElement | RadioNodeList | null)?.value ?? "";
    const who = val("who");
    const [d, m, y] = [Number(val("dobDay")), Number(val("dobMonth")), Number(val("dobYear"))];
    let age: number | null = null;
    let bad: RK | null = null;
    if (d && m && y) {
      const date = new Date(Date.UTC(y, m - 1, d));
      if (date.getUTCDate() !== d) bad = "err.date";
      else {
        age = ageOn(date);
        const g = val("gender") as "male" | "female" | "";
        if (g && age < MIN_AGE[g]) bad = g === "male" ? "err.men" : "err.women";
      }
    }
    if (who !== live.who || age !== live.age || bad !== live.bad) setLive({ who, age, bad });
  };

  // Most people look for the other gender: pre-pick it once, unless "Looking for" is already answered.
  const setSeeking = (form: HTMLFormElement | null, gender: string) => {
    const seeking = form?.elements.namedItem("seeking") as RadioNodeList | null;
    if (seeking) seeking.value = gender === "male" ? "female" : "male";
  };
  const pickWho = (e: React.ChangeEvent<HTMLInputElement>) => {
    const g = PROFILE_FOR[e.currentTarget.value as ProfileFor].gender;
    const gender = e.currentTarget.form?.elements.namedItem("gender") as RadioNodeList | null;
    if (g && gender) { gender.value = g; setSeeking(e.currentTarget.form, g); }
  };

  if (s.ok) return <MailSent message={s.message} strings={strings} href="/register" />;

  return (
    <form key={formKey} action={action} className="grid gap-5" noValidate onChange={readLive}>
      {s.errors?.form && <p className="notice notice-bad" role="alert">{s.errors.form}</p>}
      <div ref={top} className="grid gap-2 scroll-mt-24" data-step-nav="">
        <div className="flex items-center justify-between text-sm">
          <span className="font-bold text-rose">{t("reg.stepOf", { n: step })}</span>
          <span className="text-muted">{step === 1 ? t("reg.step1") : t("reg.step2")}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5" aria-hidden="true">
          <span className="h-1.5 rounded-full bg-rose" />
          <span className={`h-1.5 rounded-full transition-colors ${step === 2 ? "bg-rose" : "bg-line"}`} />
        </div>
      </div>
      <div ref={one} data-step="1" className={`grid gap-5 ${step === 1 ? "" : "hidden"}`}>
      <p className="eyebrow hidden" data-step-label="">1 · {t("reg.step1")}</p>
      <fieldset className="grid gap-2.5">
        <legend className="label mb-1">{t("reg.for")}</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PROFILE_FOR) as ProfileFor[]).map((w) => (
            <label key={w} className="chip">
              <input type="radio" name="who" value={w} defaultChecked={v.who === w} required onChange={pickWho} />
              {t(`who.${w}`)}
            </label>
          ))}
        </div>
        {live.who && live.who !== "self" && <p className="hint">{t("reg.managedHint")}</p>}
        <Err s={s} k="who" />
      </fieldset>

      {/* One question first; its answer opens the rest (CSS, .after-who, so a tap before the page is ready counts too). */}
      <div className="after-who gap-5">
      <fieldset className={`gap-3 ${known ? "hidden" : "grid"}`}>
        <legend className="label mb-1">{t("reg.gender")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {[["male", t("reg.man"), "arjun"], ["female", t("reg.woman"), "aditi"]].map(([val, lab, art]) => (
            <label key={val} className="flex flex-col items-center gap-2 cursor-pointer rounded-2xl border border-line-strong bg-surface px-3 pt-3 pb-2.5 font-semibold transition hover:border-ink has-[:checked]:border-rose has-[:checked]:bg-rose-soft has-[:checked]:text-rose-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-rose relative">
              <input type="radio" name="gender" value={val} defaultChecked={v.gender === val} required onChange={(e) => setSeeking(e.currentTarget.form, e.currentTarget.value)} className="sr-only" />
              <span aria-hidden="true" className="relative size-14 overflow-hidden rounded-full border-2 border-gold bg-sunken"><Image src={`/art/${art}.webp`} alt="" fill sizes="56px" className="object-cover object-top scale-125 origin-top" /></span>
              {lab}
            </label>
          ))}
        </div>
        <Err s={s} k="gender" />
      </fieldset>

      {/* Picked for them once the answer above is known; one tap changes it. */}
      <fieldset className="after-gender gap-2">
        <legend className="label mb-1">{t("reg.seeking")}</legend>
        <div className="seg max-w-xs">
          {[["female", t("reg.bride")], ["male", t("reg.groom")]].map(([val, lab]) => (
            <label key={val}><input type="radio" name="seeking" value={val} defaultChecked={v.seeking === val} required />{lab}</label>
          ))}
        </div>
        <Err s={s} k="seeking" />
      </fieldset>

      <div className="field">
        <label htmlFor="fullName">{live.who === "self" ? t("reg.nameSelf") : t("reg.name")}</label>
        <input id="fullName" name="fullName" className="input" autoComplete="name" defaultValue={v.fullName} required {...inv("fullName")} />
        <Err s={s} k="fullName" />
      </div>

      <fieldset className="grid gap-2">
        <legend className="label">{t("reg.dob")}</legend>
        <p className="hint">{t("reg.dobHint")}</p>
        <div className="@container">
        <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] @[18.5rem]:grid-cols-[4.75rem_minmax(0,1fr)_5.5rem] gap-2 [&>select]:pl-3.5 [&>select]:pr-8 [&>select]:bg-[position:right_0.75rem_center]">
          <select name="dobDay" aria-label={t("reg.day")} className="input" defaultValue={v.dobDay ?? ""} required {...inv("dobDay")}>
            <option value="" disabled>{t("reg.day")}</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
          <select name="dobMonth" aria-label={t("reg.month")} className="input" defaultValue={v.dobMonth ?? ""} required>
            <option value="" disabled>{t("reg.month")}</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{t(`month.${i + 1}` as RK)}</option>)}
          </select>
          <select name="dobYear" aria-label={t("reg.year")} className="input col-span-2 @[18.5rem]:col-span-1" defaultValue={v.dobYear ?? ""} required {...inv("dobYear")}>
            <option value="" disabled>{t("reg.year")}</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        </div>
        <Err s={s} k="dobDay" />
        <Err s={s} k="dobMonth" />
        <Err s={s} k="dobYear" />
        {!s.errors?.dobDay && !s.errors?.dobYear && (live.bad
          ? <p className="error" role="alert">{t(live.bad)}</p>
          : live.age !== null && <p className="hint font-semibold text-ok" aria-live="polite">{t("reg.ageIs", { n: live.age })}</p>)}
      </fieldset>

      {stepErr && <p className="error" role="alert">{t("reg.fillStep")}</p>}
      <button type="button" onClick={next} className="btn btn-primary btn-lg w-full" data-step-nav="">
        {t("reg.next")}<ArrowRight size={18} aria-hidden="true" />
      </button>
      </div>
      </div>

      <div data-step="2" className={`grid gap-5 ${step === 2 ? "" : "hidden"}`}>
      <button type="button" onClick={() => go(1)} className="btn btn-quiet justify-self-start px-0" data-step-nav="">
        <ArrowLeft size={17} aria-hidden="true" />{t("reg.back")}
      </button>
      <p className="eyebrow hidden" data-step-label="">2 · {t("reg.step2")}</p>
      <div className="field">
        <label htmlFor="phone">{t("reg.phone")}</label>
        <input id="phone" name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" defaultValue={v.phone} required {...inv("phone")} />
        <p className="hint">{t("reg.phoneHint")}</p>
        <Err s={s} k="phone" />
      </div>

      <div className="field">
        <label htmlFor="email">{t("reg.email")}</label>
        <input id="email" name="email" className="input" type="email" autoComplete="email" defaultValue={v.email} required {...inv("email")} />
        <Err s={s} k="email" />
      </div>

      <div className="field">
        <label htmlFor="password">{t("reg.password")}</label>
        <p className="sr-only" id="pw-hint">{t("reg.passwordHint")}</p>
        <PasswordField s={strings} autoComplete="new-password" rules invalid={!!s.errors?.password} describedBy={s.errors?.password ? "password-err" : "pw-hint"} />
        <Err s={s} k="password" />
      </div>

      <div className="grid gap-3 rounded-2xl bg-sunken p-4">
        <label className="flex gap-3 items-start">
          <input type="checkbox" name="consentTerms" className="mt-1 size-4 shrink-0" defaultChecked={v.consentTerms === "on"} required />
          <span>{t("reg.consent1a")} <Link href="/terms" target="_blank">{t("reg.consent1b")}</Link> {t("reg.consent1c")} <Link href="/privacy" target="_blank">{t("reg.consent1d")}</Link>{lang === "hi" ? " " : ""}{t("reg.consent1e")}</span>
        </label>
        <Err s={s} k="consentTerms" />
        <label className="flex gap-3 items-start">
          <input type="checkbox" name="consentData" className="mt-1 size-4 shrink-0" defaultChecked={v.consentData === "on"} required />
          <span>{t("reg.consent2")}</span>
        </label>
        <Err s={s} k="consentData" />
      </div>

      <SubmitButton className="btn btn-primary btn-lg w-full" pending={t("reg.pending")}>{t("reg.submit")}</SubmitButton>
      </div>
      <p className="text-center text-muted">{t("reg.have")} <Link href="/login">{t("nav.login")}</Link></p>
    </form>
  );
}
