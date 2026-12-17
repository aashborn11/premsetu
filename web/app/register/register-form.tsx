"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PasswordField } from "@/components/password-field";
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
      <p className="eyebrow">1 · {t("reg.step1")}</p>
      <fieldset className="grid gap-3">
        <legend className="label mb-1">{t("reg.for")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {[["male", t("reg.man")], ["female", t("reg.woman")]].map(([val, lab]) => (
            <label key={val} className="flex gap-2.5 items-center cursor-pointer rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold transition-colors hover:border-ink has-[:checked]:border-rose has-[:checked]:bg-rose-soft has-[:checked]:text-rose-ink">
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
            <label key={val} className="flex gap-2.5 items-center cursor-pointer rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold transition-colors hover:border-ink has-[:checked]:border-rose has-[:checked]:bg-rose-soft has-[:checked]:text-rose-ink">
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
        <div className="@container">
        <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] @[18.5rem]:grid-cols-[4.75rem_minmax(0,1fr)_5.5rem] gap-2 [&>select]:pl-3.5 [&>select]:pr-8 [&>select]:bg-[position:right_0.75rem_center]">
          <select name="dobDay" aria-label={t("reg.day")} className="input" defaultValue={v.dobDay ?? ""} required {...inv("dobDay")}>
            <option value="" disabled>{t("reg.day")}</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
          <select name="dobMonth" aria-label={t("reg.month")} className="input" defaultValue={v.dobMonth ?? ""} required>
            <option value="" disabled>{t("reg.month")}</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{t(`month.${i + 1}` as Key)}</option>)}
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
      </fieldset>

      <p className="eyebrow border-t border-line pt-5">2 · {t("reg.step2")}</p>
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
        <p className="hint" id="pw-hint">{t("reg.passwordHint")}</p>
        <PasswordField lang={lang} autoComplete="new-password" rules invalid={!!s.errors?.password} describedBy={s.errors?.password ? "password-err" : "pw-hint"} />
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
      <p className="text-center text-muted">{t("reg.have")} <Link href="/login">{t("nav.login")}</Link></p>
    </form>
  );
}
