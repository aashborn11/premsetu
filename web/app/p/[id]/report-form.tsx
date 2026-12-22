"use client";

import { useActionState } from "react";
import { ChevronDown, Flag } from "lucide-react";
import { reportAction, type FormState } from "@/app/actions";
import { REPORT_KINDS, type ReportKind } from "@/lib/fields";
import { SubmitButton } from "@/components/submit-button";
import { tr, type Strings } from "@/lib/i18n-client";
import type { REPORT_KEYS } from "@/lib/i18n-keys";

export function ReportForm({ id, strings }: { id: string; strings: Strings<(typeof REPORT_KEYS)[number]> }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(reportAction, {});
  if (s.ok) return <p className="notice notice-ok" role="status">{s.message}</p>;
  return (
    <details className="group text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-muted py-2.5 min-h-11 hover:text-ink [&::-webkit-details-marker]:hidden">
        <Flag size={15} aria-hidden="true" /><span className="flex-1">{t("p.report")}</span>
        <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <form action={action} className="grid gap-3 mt-3">
        <input type="hidden" name="id" value={id} />
        <fieldset className="grid gap-2">
          <legend className="label mb-1">{t("p.reportWhat")}</legend>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(REPORT_KINDS) as ReportKind[]).map((k) => (
              <label key={k} className="chip chip-sm"><input type="radio" name="kind" value={k} />{t(`rk.${k}`)}</label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="reason">{t("p.reportMore")}</label>
          <textarea id="reason" name="reason" className="input min-h-20" maxLength={460} placeholder={t("p.reportPh")}
            aria-invalid={!!s.errors?.reason || undefined} aria-describedby={s.errors?.reason ? "reason-err" : undefined} />
          {s.errors?.reason && <p id="reason-err" className="error">{s.errors.reason}</p>}
        </div>
        <label className="flex items-center gap-2.5 min-h-9 font-semibold"><input type="checkbox" name="block" className="size-4.5 accent-[var(--color-rose)]" />{t("p.reportBlock")}</label>
        <SubmitButton className="btn btn-danger justify-self-start" pending={t("common.sending")}>{t("p.reportSend")}</SubmitButton>
      </form>
    </details>
  );
}
