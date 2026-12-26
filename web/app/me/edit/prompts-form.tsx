"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { savePromptsAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { forGender, MAX_PROMPTS, PROMPT_IDS, type Prompt } from "@/lib/fields";
import type { Key } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";
import { ContactWarning } from "@/components/contact-warning";
import { hasContactDetails } from "@/lib/contact-check";

export function PromptsForm({ strings, prompts, gender }: { strings: Partial<Record<Key, string>>; prompts: Prompt[]; gender: "male" | "female" }) {
  const t = trKeys<Key>(strings);
  const [s, action] = useActionState<FormState, FormData>(savePromptsAction, {});
  const formKey = useFormKey(s);
  const val = (k: string, fallback: string) => s.values?.[k] ?? fallback;
  const err = (k: string) => s.errors?.[k];
  // Chosen questions (to grey out a question already used in another slot) and answer lengths (live counter).
  const [qs, setQs] = useState(() => Array.from({ length: MAX_PROMPTS }, (_, i) => val(`q${i}`, prompts[i]?.q ?? "")));
  const [lens, setLens] = useState(() => Array.from({ length: MAX_PROMPTS }, (_, i) => val(`a${i}`, prompts[i]?.a ?? "").length));
  const [bad, setBad] = useState(() => Array.from({ length: MAX_PROMPTS }, (_, i) => hasContactDetails(val(`a${i}`, prompts[i]?.a ?? ""))));
  const setAt = <T,>(arr: T[], i: number, v: T) => arr.map((x, j) => (j === i ? v : x));
  const answers = useRef<(HTMLTextAreaElement | null)[]>([]);
  // Only the first empty slot starts open, so the page shows one thing to do instead of two blank forms.
  const firstEmpty = Array.from({ length: MAX_PROMPTS }, (_, i) => i).find((i) => !val(`q${i}`, prompts[i]?.q ?? "") || !val(`a${i}`, prompts[i]?.a ?? "").trim());
  // Like the profile form: the save button stays quiet until something changes, and leaving with
  // unsaved answers asks first.
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <form key={formKey} action={action} className="grid gap-4" noValidate onChange={() => setDirty(true)} onInput={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {Array.from({ length: MAX_PROMPTS }, (_, i) => {
        const a = val(`a${i}`, prompts[i]?.a ?? "");
        return (
          // Answered questions fold to one row; only the first empty slot (or one with an error) starts open.
          <details key={i} open={i === firstEmpty || !!err(`q${i}`) || !!err(`a${i}`)} className="group rounded-2xl border border-line bg-page">
          <summary className="flex items-center gap-3 px-4 py-3.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="grid min-w-0 flex-1">
              <span className="font-semibold truncate">{qs[i] ? forGender(t(`pq.${qs[i]}` as Key), gender) : t("pq.slot", { n: i + 1 })}</span>
              <span className={`text-sm truncate ${a.trim() ? "text-muted" : "text-warn"}`}>{a.trim() || t("ed.notSet")}</span>
            </span>
            <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <fieldset className="px-4 pb-4 grid gap-2">
            <legend className="sr-only">{t("pq.slot", { n: i + 1 })}</legend>
            {/* Tap a question instead of opening a list; a question used in another slot is left out. */}
            <div role="radiogroup" aria-label={t("pq.question")} className="flex flex-wrap gap-2"
              aria-invalid={!!err(`q${i}`) || undefined} aria-describedby={err(`q${i}`) ? `q${i}-err` : undefined}>
              {PROMPT_IDS.filter((id) => !qs.some((x, j) => j !== i && x === id)).map((id) => (
                <label key={id} className="chip chip-sm">
                  <input type="radio" name={`q${i}`} value={id} checked={qs[i] === id}
                    onChange={() => setQs((o) => setAt(o, i, id))} />
                  {forGender(t(`pq.${id}` as Key), gender)}
                </label>
              ))}
            </div>
            {err(`q${i}`) && <p id={`q${i}-err`} className="error">{err(`q${i}`)}</p>}
            <label htmlFor={`a${i}`} className="sr-only">{t("pq.answer")}</label>
            <textarea id={`a${i}`} name={`a${i}`} rows={2} maxLength={200} defaultValue={a} className="input"
              ref={(el) => { answers.current[i] = el; }}
              placeholder={t("pq.answerPh")}
              onInput={(e) => { const v = e.currentTarget.value; setLens((o) => setAt(o, i, v.length)); setBad((o) => setAt(o, i, hasContactDetails(v))); }}
              aria-invalid={!!err(`a${i}`) || undefined} aria-describedby={`a${i}-count${err(`a${i}`) ? ` a${i}-err` : ""}`} />
            <div className="flex items-center justify-between gap-3">
              {/* A radio can't be unticked, so clearing a slot is its own small button. */}
              {(qs[i] || (lens[i] ?? 0) > 0) ? (
                <button type="button" className="btn btn-quiet btn-sm -ml-2"
                  onClick={() => {
                    setQs((o) => setAt(o, i, ""));
                    const el = answers.current[i];
                    if (el) el.value = "";
                    setLens((o) => setAt(o, i, 0)); setBad((o) => setAt(o, i, false)); setDirty(true);
                  }}>
                  <X size={15} aria-hidden="true" />{t("common.remove")}
                </button>
              ) : <span />}
              <p id={`a${i}-count`} className={`text-xs tabular-nums ${(lens[i] ?? 0) >= 180 ? "text-rose-ink font-semibold" : "text-muted"}`}>
                {lens[i] ?? 0}/200
              </p>
            </div>
            <ContactWarning show={!!bad[i] && !err(`a${i}`)} id={`a${i}-live`} text={t("err.contact")} />
            {err(`a${i}`) && <p id={`a${i}-err`} className="error">{err(`a${i}`)}</p>}
          </fieldset>
          </details>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className={`btn ${dirty ? "btn-primary" : "btn-secondary"}`} pending={t("common.saving")}>{t("pq.save")}</SubmitButton>
        {dirty ? <span className="text-sm text-muted" role="status">{t("ed.unsaved")}</span>
          : s.ok && <p className="text-ok text-sm font-semibold" role="status">{s.message}</p>}
      </div>
    </form>
  );
}
