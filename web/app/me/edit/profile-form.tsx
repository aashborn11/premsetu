"use client";

import { useActionState } from "react";
import { saveProfileAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { DIETS, FAMILY, MANAGED_BY, MANGLIK, MARITAL, RELIGIONS, STATES } from "@/lib/fields";

export type ProfileDefaults = Record<string, string>;

export function ProfileForm({ d }: { d: ProfileDefaults }) {
  const [s, action] = useActionState<FormState, FormData>(saveProfileAction, {});
  const formKey = useFormKey(s);
  const v = { ...d, ...(s.values ?? {}) };
  const err = (k: string) => s.errors?.[k];
  const inv = (k: string) => (err(k) ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});
  const E = ({ k }: { k: string }) => (err(k) ? <p id={`${k}-err`} className="error">{err(k)}</p> : null);

  const text = (k: string, lab: string, opts: { hint?: string; ph?: string; type?: string; mode?: "numeric" | "tel" } = {}) => (
    <div className="field">
      <label htmlFor={k}>{lab}</label>
      <input id={k} name={k} type={opts.type ?? "text"} inputMode={opts.mode} className="input" defaultValue={v[k] ?? ""} placeholder={opts.ph} {...inv(k)} />
      {opts.hint && <p className="hint">{opts.hint}</p>}
      <E k={k} />
    </div>
  );
  const select = (k: string, lab: string, options: readonly { value: string; label: string }[] | readonly string[], any = "Prefer not to say") => (
    <div className="field">
      <label htmlFor={k}>{lab}</label>
      <select id={k} name={k} className="input" defaultValue={v[k] ?? ""} {...inv(k)}>
        {any && <option value="">{any}</option>}
        {options.map((o) => (typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
      <E k={k} />
    </div>
  );

  return (
    <form key={formKey} action={action} className="grid gap-8">
      {s.message && <p className={`notice ${s.ok ? "notice-ok" : "notice-bad"}`} role="status">{s.message}</p>}
      {s.errors && !s.ok && <p className="notice notice-bad" role="alert">Some details need a look. They are marked below.</p>}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="text-lg font-semibold mb-3">Basics</legend>
        {text("fullName", "Full name")}
        {text("phone", "Mobile number", { type: "tel", mode: "tel", hint: "Only shown to a member you have a mutual match with." })}
        {select("maritalStatus", "Marital status", MARITAL, "")}
        {text("heightCm", "Height in cm", { mode: "numeric", ph: "165", hint: "5 ft 5 in is 165 cm; 6 ft is 183 cm." })}
        {select("managedBy", "Profile created by", MANAGED_BY, "")}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="text-lg font-semibold mb-3">Religion and family</legend>
        {select("religion", "Religion", RELIGIONS)}
        {text("community", "Community or caste", { hint: "Optional. Leave blank if it does not matter to you." })}
        {text("motherTongue", "Mother tongue", { ph: "Hindi" })}
        {select("familyType", "Family", FAMILY)}
        {select("diet", "Diet", DIETS)}
        {select("manglik", "Manglik", MANGLIK)}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="text-lg font-semibold mb-3">Where you live</legend>
        {text("city", "City or town", { ph: "Meerut" })}
        {select("state", "State", STATES, "Choose a state")}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="text-lg font-semibold mb-3">Education and work</legend>
        {text("education", "Highest education", { ph: "B.Tech, MBA, 12th…" })}
        {text("profession", "Work", { ph: "Teacher, runs a shop, software engineer…" })}
        {text("annualIncomeLakh", "Yearly income in lakh rupees", { mode: "numeric", ph: "8", hint: "Optional. Shown only to members." })}
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="text-lg font-semibold mb-3">About you</legend>
        <label htmlFor="about" className="sr-only">About you</label>
        <textarea id="about" name="about" className="input" maxLength={1200} defaultValue={v.about ?? ""} {...inv("about")}
          placeholder="A few lines about you, your family and what you hope for. Plain words work best." />
        <p className="hint">Please don&apos;t write phone numbers, emails or social media handles here.</p>
        <E k="about" />
      </fieldset>

      <div className="sticky bottom-0 -mx-5 md:-mx-7 px-5 md:px-7 py-4 bg-surface border-t border-line">
        <SubmitButton pending="Saving…">Save profile</SubmitButton>
      </div>
    </form>
  );
}
