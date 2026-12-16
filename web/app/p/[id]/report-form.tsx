"use client";

import { useActionState } from "react";
import { reportAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";

export function ReportForm({ id }: { id: string }) {
  const [s, action] = useActionState<FormState, FormData>(reportAction, {});
  if (s.ok) return <p className="notice notice-ok" role="status">{s.message}</p>;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted py-2.5 min-h-11 hover:text-ink">Report this profile</summary>
      <form action={action} className="grid gap-3 mt-3">
        <input type="hidden" name="id" value={id} />
        <div className="field">
          <label htmlFor="reason">What is wrong?</label>
          <textarea id="reason" name="reason" className="input min-h-24" maxLength={500} placeholder="For example: fake photo, asked for money, rude messages" />
          {s.errors?.reason && <p className="error">{s.errors.reason}</p>}
        </div>
        <SubmitButton className="btn btn-danger justify-self-start" pending="Sending…">Send report</SubmitButton>
      </form>
    </details>
  );
}
