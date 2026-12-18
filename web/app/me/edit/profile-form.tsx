"use client";

import { useActionState } from "react";
import { saveProfileAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { DIETS, FAMILY, MANAGED_BY, MANGLIK, MARITAL, RELIGIONS, STATES } from "@/lib/fields";
import { translator, type Key, type Lang } from "@/lib/i18n-dict";
import { ContactWarning, useContactCheck } from "@/components/contact-warning";

export type ProfileDefaults = Record<string, string>;

export function ProfileForm({ d, lang }: { d: ProfileDefaults; lang: Lang }) {
  const t = translator(lang);
  const opts = (list: readonly { value: string }[], prefix: string) => list.map((o) => ({ value: o.value, label: t(`${prefix}${o.value}` as Key) }));
  const religions = RELIGIONS.map((r) => ({ value: r, label: t(`rel.${r}` as Key) }));
  const [s, action] = useActionState<FormState, FormData>(saveProfileAction, {});
  const formKey = useFormKey(s);
  const [aboutBad, checkAbout] = useContactCheck(s.values?.about ?? d.about ?? "");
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
  const select = (k: string, lab: string, options: readonly { value: string; label: string }[] | readonly string[], any = t("ed.noSay")) => (
    <div className="field">
      <label htmlFor={k}>{lab}</label>
      <select id={k} name={k} className="input" defaultValue={v[k] ?? ""} {...inv(k)}>
        {any && <option value="">{any}</option>}
        {options.map((o) => (typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
      <E k={k} />
    </div>
  );

  // Short lists are one tap each instead of a dropdown. "" is "prefer not to say" where that is allowed.
  const chips = (k: string, lab: string, options: readonly { value: string; label: string }[], any: string | null = t("ed.noSay")) => (
    <fieldset className="grid gap-2 sm:col-span-2" {...(err(k) ? { "aria-describedby": `${k}-err` } : {})}>
      <legend className="label mb-1">{lab}</legend>
      <div className="flex flex-wrap gap-2">
        {[...options, ...(any ? [{ value: "", label: any }] : [])].map((o) => (
          <label key={o.value || "none"} className="chip chip-sm">
            <input type="radio" name={k} value={o.value} defaultChecked={(v[k] || (any === null ? options[0]?.value : "") || "") === o.value} />
            {o.label}
          </label>
        ))}
      </div>
      <E k={k} />
    </fieldset>
  );

  return (
    <form key={formKey} action={action} className="grid gap-8">
      {s.message && <p className={`notice ${s.ok ? "notice-ok" : "notice-bad"}`} role="status">{s.message}</p>}
      {s.errors && !s.ok && <p className="notice notice-bad" role="alert">{t("ed.check")}</p>}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-3">{t("ed.basics")}</legend>
        {text("fullName", t("ed.fullName"))}
        {text("phone", t("ed.phone"), { type: "tel", mode: "tel", hint: t("ed.phoneHint") })}
        {chips("maritalStatus", t("p.marital"), opts(MARITAL, "opt."), null)}
        {text("heightCm", t("ed.heightCm"), { mode: "numeric", ph: "165", hint: t("ed.heightHint") })}
        {chips("managedBy", t("ed.createdBy"), opts(MANAGED_BY, "mb."), null)}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-3">{t("ed.relFam")}</legend>
        {select("religion", t("p.religion"), religions)}
        {text("community", t("ed.community"), { hint: t("ed.communityHint") })}
        {text("motherTongue", t("p.tongue"), { ph: "Hindi" })}
        {chips("familyType", t("p.family"), opts(FAMILY, "opt."))}
        {chips("diet", t("p.diet"), opts(DIETS, "opt."))}
        {chips("manglik", t("p.manglik"), opts(MANGLIK, "opt."))}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-3">{t("ed.where")}</legend>
        {text("city", t("ed.city"), { ph: "Meerut" })}
        {select("state", t("browse.state"), STATES, t("ed.chooseState"))}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="eyebrow mb-3">{t("ed.eduWork")}</legend>
        {text("education", t("ed.edu"), { ph: t("ed.eduPh") })}
        {text("profession", t("p.work"), { ph: t("ed.workPh") })}
        {text("annualIncomeLakh", t("ed.income"), { mode: "numeric", ph: "8", hint: t("ed.incomeHint") })}
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="eyebrow mb-3">{t("ed.aboutYou")}</legend>
        <label htmlFor="about" className="sr-only">{t("ed.aboutYou")}</label>
        <textarea id="about" name="about" className="input" maxLength={1200} defaultValue={v.about ?? ""} {...inv("about")}
          placeholder={t("ed.aboutPh")} onInput={(e) => checkAbout(e.currentTarget.value)} />
        <p className="hint">{t("ed.aboutHint")}</p>
        <ContactWarning show={aboutBad && !err("about")} id="about-live" text={t("err.contact")} />
        <E k="about" />
      </fieldset>

      <div className="sticky bottom-[4.6rem] lg:bottom-0 z-10 -mx-5 md:-mx-7 px-5 md:px-7 py-4 bg-surface/95 backdrop-blur border-t border-line rounded-b-[20px]">
        <SubmitButton className="btn btn-primary w-full sm:w-auto" pending={t("common.saving")}>{t("ed.save")}</SubmitButton>
      </div>
    </form>
  );
}
