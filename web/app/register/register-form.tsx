"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { MANAGED_BY, MONTHS } from "@/lib/fields";

const thisYear = new Date().getFullYear();
const YEARS = Array.from({ length: thisYear - 18 - 1940 + 1 }, (_, i) => thisYear - 18 - i);

function Err({ s, k }: { s: FormState; k: string }) {
  const m = s.errors?.[k];
  return m ? <p id={`${k}-err`} className="error">{m}</p> : null;
}

export function RegisterForm() {
  const [s, action] = useActionState<FormState, FormData>(registerAction, {});
  const formKey = useFormKey(s);
  const v = s.values ?? {};
  const inv = (k: string) => (s.errors?.[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});

  if (s.ok) return <p className="notice notice-ok" role="status">{s.message}</p>;

  return (
    <form key={formKey} action={action} className="grid gap-5" noValidate>
      <fieldset className="grid gap-3">
        <legend className="label mb-1">This profile is for</legend>
        <div className="grid grid-cols-2 gap-3">
          {[["male", "A man"], ["female", "A woman"]].map(([val, lab]) => (
            <label key={val} className="card p-3 flex gap-2 items-center cursor-pointer has-[:checked]:border-rose has-[:checked]:bg-rose-soft">
              <input type="radio" name="gender" value={val} defaultChecked={v.gender === val} required />
              {lab}
            </label>
          ))}
        </div>
        <Err s={s} k="gender" />
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="label mb-1">Looking for</legend>
        <div className="grid grid-cols-2 gap-3">
          {[["female", "A bride"], ["male", "A groom"]].map(([val, lab]) => (
            <label key={val} className="card p-3 flex gap-2 items-center cursor-pointer has-[:checked]:border-rose has-[:checked]:bg-rose-soft">
              <input type="radio" name="seeking" value={val} defaultChecked={v.seeking === val} required />
              {lab}
            </label>
          ))}
        </div>
        <Err s={s} k="seeking" />
      </fieldset>

      <div className="field">
        <label htmlFor="managedBy">Who is creating this profile?</label>
        <select id="managedBy" name="managedBy" className="input" defaultValue={v.managedBy ?? "self"}>
          {MANAGED_BY.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <p className="hint">Parents and family are welcome to make a profile, with the person&apos;s agreement.</p>
      </div>

      <div className="field">
        <label htmlFor="fullName">Full name of the person getting married</label>
        <input id="fullName" name="fullName" className="input" autoComplete="name" defaultValue={v.fullName} required {...inv("fullName")} />
        <Err s={s} k="fullName" />
      </div>

      <fieldset className="grid gap-2">
        <legend className="label">Date of birth</legend>
        <p className="hint">Men must be 21 or older and women 18 or older, the legal age to marry in India.</p>
        <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
          <select name="dobDay" aria-label="Day" className="input" defaultValue={v.dobDay ?? ""} required {...inv("dobDay")}>
            <option value="" disabled>Day</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
          <select name="dobMonth" aria-label="Month" className="input" defaultValue={v.dobMonth ?? ""} required>
            <option value="" disabled>Month</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <select name="dobYear" aria-label="Year" className="input" defaultValue={v.dobYear ?? ""} required {...inv("dobYear")}>
            <option value="" disabled>Year</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <Err s={s} k="dobDay" />
        <Err s={s} k="dobMonth" />
        <Err s={s} k="dobYear" />
      </fieldset>

      <div className="field">
        <label htmlFor="phone">Mobile number</label>
        <input id="phone" name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" defaultValue={v.phone} required {...inv("phone")} />
        <p className="hint">Shown only to a member you have a mutual match with.</p>
        <Err s={s} k="phone" />
      </div>

      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" className="input" type="email" autoComplete="email" defaultValue={v.email} required {...inv("email")} />
        <Err s={s} k="email" />
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" className="input" type="password" autoComplete="new-password" required {...inv("password")} />
        <p className="hint">At least 8 characters, with a capital letter, a small letter and a number.</p>
        <Err s={s} k="password" />
      </div>

      <div className="grid gap-3 rounded-[14px] bg-sunken p-4">
        <label className="flex gap-3 items-start">
          <input type="checkbox" name="consentTerms" className="mt-1 size-4 shrink-0" defaultChecked={v.consentTerms === "on"} required />
          <span>I agree to the <Link href="/terms" target="_blank">Terms</Link> and the <Link href="/privacy" target="_blank">Privacy Policy</Link>, and I am creating this profile for myself or with the person&apos;s permission.</span>
        </label>
        <Err s={s} k="consentTerms" />
        <label className="flex gap-3 items-start">
          <input type="checkbox" name="consentData" className="mt-1 size-4 shrink-0" defaultChecked={v.consentData === "on"} required />
          <span>I agree that my first name, age, city, religion and work may be shown to visitors, and my full profile to members, after it is approved. I can hide or delete it at any time.</span>
        </label>
        <Err s={s} k="consentData" />
      </div>

      <SubmitButton pending="Creating your profile…">Create free profile</SubmitButton>
      <p className="text-center text-muted">Already have an account? <Link href="/login">Log in</Link></p>
    </form>
  );
}
