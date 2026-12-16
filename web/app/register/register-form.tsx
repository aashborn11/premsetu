"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { MANAGED_BY, MONTHS } from "@/lib/fields";
import { translator, type Key, type Lang } from "@/lib/i18n-dict";

const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: thisYear - 18 - 1940 + 1 }, (_, i) => thisYear - 18 - i);

function Err({ s, k }: { s: FormState; k: string }) {
  const m = s.errors?.[k];
  return m ? <p id={`${k}-err`} className="error">{m}</p> : null;
}

export function RegisterForm({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(registerAction, {});
  const formKey = useFormKey(s);
  const v = s.values ?? {};
  const inv = (k: string) => (s.errors?.[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});

  if (s.ok) return <p className="notice notice-ok" role="status">{s.message}</p>;

  return (
    <form key={formKey} action={action} className="grid gap-5" noValidate>
      <fieldset className="grid gap-3">
        <legend className="label mb-1">{t("reg.for")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {[["male", t("reg.man")], ["female", t("reg.woman")]].map(([val, lab]) => (
            <label key={val} className="card p-3 flex gap-2 items-center cursor-pointer has-[:checked]:border-rose has-[:checked]:bg-rose-soft">
              <input type="radio" name="gender" value={val} defaultChecked={v.gender === val} required />
              {lab}
            </label>
          ))}
        </div>
        <Err s={s} k="gender" />
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="label mb-1">{t("reg.seeking")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {[["female", t("reg.bride")], ["male", t("reg.groom")]].map(([val, lab]) => (
            <label key={val} className="card p-3 flex gap-2 items-center cursor-pointer has-[:checked]:border-rose has-[:checked]:bg-rose-soft">
              <input type="radio" name="seeking" value={val} defaultChecked={v.seeking === val} required />
              {lab}
            </label>
          ))}
        </div>
        <Err s={s} k="seeking" />
      </fieldset>

      <div className="field">
        <label htmlFor="managedBy">{t("reg.managedBy")}</label>
        <select id="managedBy" name="managedBy" className="input" defaultValue={v.managedBy ?? "self"}>
          {MANAGED_BY.map((m) => <option key={m.value} value={m.value}>{t(`mb.${m.value}`)}</option>)}
        </select>
        <p className="hint">{t("reg.managedHint")}</p>
      </div>

      <div className="field">
        <label htmlFor="fullName">{t("reg.name")}</label>
        <input id="fullName" name="fullName" className="input" autoComplete="name" defaultValue={v.fullName} required {...inv("fullName")} />
        <Err s={s} k="fullName" />
      </div>

      <fieldset className="grid gap-2">
        <legend className="label">{t("reg.dob")}</legend>
        <p className="hint">{t("reg.dobHint")}</p>
        <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
          <select name="dobDay" aria-label={t("reg.day")} className="input" defaultValue={v.dobDay ?? ""} required {...inv("dobDay")}>
            <option value="" disabled>{t("reg.day")}</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
          <select name="dobMonth" aria-label={t("reg.month")} className="input" defaultValue={v.dobMonth ?? ""} required>
            <option value="" disabled>{t("reg.month")}</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{t(`month.${i + 1}` as Key)}</option>)}
          </select>
          <select name="dobYear" aria-label={t("reg.year")} className="input" defaultValue={v.dobYear ?? ""} required {...inv("dobYear")}>
            <option value="" disabled>{t("reg.year")}</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <Err s={s} k="dobDay" />
        <Err s={s} k="dobMonth" />
        <Err s={s} k="dobYear" />
      </fieldset>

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
        <input id="password" name="password" className="input" type="password" autoComplete="new-password" required {...inv("password")} />
        <p className="hint">{t("reg.passwordHint")}</p>
        <Err s={s} k="password" />
      </div>

      <div className="grid gap-3 rounded-[14px] bg-sunken p-4">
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

      <SubmitButton pending={t("reg.pending")}>{t("reg.submit")}</SubmitButton>
      <p className="text-center text-muted">{t("reg.have")} <Link href="/login">{t("nav.login")}</Link></p>
    </form>
  );
}
