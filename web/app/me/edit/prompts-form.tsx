"use client";

import { useActionState } from "react";
import { savePromptsAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { MAX_PROMPTS, PROMPT_IDS, type Prompt } from "@/lib/fields";
import { translator, type Key, type Lang } from "@/lib/i18n-dict";

export function PromptsForm({ lang, prompts }: { lang: Lang; prompts: Prompt[] }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(savePromptsAction, {});
  const formKey = useFormKey(s);
  const val = (k: string, fallback: string) => s.values?.[k] ?? fallback;
  const err = (k: string) => s.errors?.[k];
  return (
    <form key={formKey} action={action} className="grid gap-4" noValidate>
      {Array.from({ length: MAX_PROMPTS }, (_, i) => {
        const q = val(`q${i}`, prompts[i]?.q ?? "");
        const a = val(`a${i}`, prompts[i]?.a ?? "");
        return (
          <fieldset key={i} className="rounded-2xl border border-line bg-page p-4 grid gap-2">
            <legend className="sr-only">{t("pq.slot", { n: i + 1 })}</legend>
            <label htmlFor={`q${i}`} className="sr-only">{t("pq.question")}</label>
            <select id={`q${i}`} name={`q${i}`} defaultValue={q} className="input font-semibold"
              aria-invalid={!!err(`q${i}`) || undefined} aria-describedby={err(`q${i}`) ? `q${i}-err` : undefined}>
              <option value="">{t("pq.choose")}</option>
              {PROMPT_IDS.map((id) => <option key={id} value={id}>{t(`pq.${id}` as Key)}</option>)}
            </select>
            {err(`q${i}`) && <p id={`q${i}-err`} className="error">{err(`q${i}`)}</p>}
            <label htmlFor={`a${i}`} className="sr-only">{t("pq.answer")}</label>
            <textarea id={`a${i}`} name={`a${i}`} rows={2} maxLength={200} defaultValue={a} className="input"
              placeholder={t("pq.answerPh")}
              aria-invalid={!!err(`a${i}`) || undefined} aria-describedby={err(`a${i}`) ? `a${i}-err` : undefined} />
            {err(`a${i}`) && <p id={`a${i}-err`} className="error">{err(`a${i}`)}</p>}
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-primary" pending={t("common.saving")}>{t("pq.save")}</SubmitButton>
        {s.ok && <p className="text-ok text-sm font-semibold" role="status">{s.message}</p>}
      </div>
    </form>
  );
}
