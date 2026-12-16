"use client";

import { useActionState } from "react";
import { savePrefsAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { MARITAL, RELIGIONS, STATES } from "@/lib/fields";
import { translator, type Key, type Lang } from "@/lib/i18n-dict";

const AGES = Array.from({ length: 63 }, (_, i) => 18 + i);

export type PrefsDefaults = { ageMin: number; ageMax: number; religions: string[]; states: string[]; marital: string[] };

export function PrefsForm({ d, isMember, lang }: { d: PrefsDefaults; isMember: boolean; lang: Lang }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(savePrefsAction, {});
  const key = useFormKey(s);
  return (
    <form key={key} action={action} className="grid gap-8">
      {s.message && <p className="notice notice-ok" role="status">{s.message}</p>}

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-2">{t("pr.age")}</legend>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <div className="field">
            <label htmlFor="ageMin">{t("pr.from")}</label>
            <select id="ageMin" name="ageMin" className="input" defaultValue={d.ageMin}>
              {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ageMax">{t("pr.to")}</label>
            <select id="ageMax" name="ageMax" className="input" defaultValue={d.ageMax} aria-invalid={!!s.errors?.ageMax}>
              {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
        {s.errors?.ageMax && <p className="error">{s.errors.ageMax}</p>}
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-1">{t("pr.religion")}</legend>
        <p className="hint">{t("pr.anyRel")}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {RELIGIONS.map((r) => (
            <label key={r} className="flex gap-2 items-center">
              <input type="checkbox" name="religions" value={r} defaultChecked={d.religions.includes(r)} className="size-4" />
              {t(`rel.${r}` as Key)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-1">{t("pr.marital")}</legend>
        <p className="hint">{t("pr.anyMar")}{!isMember && t("pr.onceMember")}</p>
        <div className="grid grid-cols-2 gap-2">
          {MARITAL.map((m) => (
            <label key={m.value} className="flex gap-2 items-center">
              <input type="checkbox" name="marital" value={m.value} defaultChecked={d.marital.includes(m.value)} className="size-4" />
              {t(`opt.${m.value}` as Key)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-1">{t("pr.where")}</legend>
        <details open={d.states.length > 0}>
          <summary className="cursor-pointer text-sm font-semibold text-rose-ink w-fit">
            {d.states.length ? (d.states.length === 1 ? t("pr.state1") : t("pr.stateN", { n: d.states.length })) : t("pr.anywhere")}
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3">
            {STATES.map((st) => (
              <label key={st} className="flex gap-2 items-center">
                <input type="checkbox" name="states" value={st} defaultChecked={d.states.includes(st)} className="size-4" />
                {st}
              </label>
            ))}
          </div>
        </details>
      </fieldset>

      <SubmitButton className="btn btn-primary justify-self-start" pending={t("common.saving")}>{t("pr.save")}</SubmitButton>
    </form>
  );
}
