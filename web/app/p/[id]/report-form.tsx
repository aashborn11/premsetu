"use client";

import { useActionState } from "react";
import { ChevronDown, Flag } from "lucide-react";
import { reportAction, type FormState } from "@/app/actions";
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
        <div className="field">
          <label htmlFor="reason">{t("p.reportWhat")}</label>
          <textarea id="reason" name="reason" className="input min-h-24" maxLength={500} placeholder={t("p.reportPh")} />
          {s.errors?.reason && <p className="error">{s.errors.reason}</p>}
        </div>
        <SubmitButton className="btn btn-danger justify-self-start" pending={t("common.sending")}>{t("p.reportSend")}</SubmitButton>
      </form>
    </details>
  );
}
