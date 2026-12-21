"use client";

import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { forgotPasswordAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { tr, type Strings } from "@/lib/i18n-client";
import type { FORGOT_KEYS } from "@/lib/i18n-keys";

export function ForgotForm({ strings }: { strings: Strings<(typeof FORGOT_KEYS)[number]> }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(forgotPasswordAction, {});
  if (s.ok) {
    return (
      <div className="grid gap-3 justify-items-center text-center" role="status">
        <span className="grid place-items-center size-14 rounded-full bg-ok-soft text-ok" aria-hidden="true"><MailCheck size={26} /></span>
        <p className="font-semibold">{s.message}</p>
        <p className="text-sm text-muted">{t("fp.spam")}</p>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-5" noValidate>
      <div className="field">
        <label htmlFor="email">{t("login.email")}</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={s.values?.email} required
          aria-invalid={!!s.errors?.email || undefined} aria-describedby={s.errors?.email ? "email-err" : undefined} />
        {s.errors?.email && <p id="email-err" className="error">{s.errors.email}</p>}
      </div>
      <SubmitButton className="btn btn-primary btn-lg w-full" pending={t("common.sending")}>{t("fp.submit")}</SubmitButton>
    </form>
  );
}
