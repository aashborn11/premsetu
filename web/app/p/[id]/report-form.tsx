"use client";

import { useActionState } from "react";
import { reportAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { translator, type Lang } from "@/lib/i18n-dict";

export function ReportForm({ id, lang }: { id: string; lang: Lang }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(reportAction, {});
  if (s.ok) return <p className="notice notice-ok" role="status">{s.message}</p>;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted py-2.5 min-h-11 hover:text-ink">{t("p.report")}</summary>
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
