"use client";

import { useActionState } from "react";
import { forgotPasswordAction, type FormState } from "@/app/actions";
import { MailSent } from "@/components/mail-sent";
import { SubmitButton } from "@/components/submit-button";
import { tr, type Strings } from "@/lib/i18n-client";
import type { FORGOT_KEYS } from "@/lib/i18n-keys";

export function ForgotForm({ strings }: { strings: Strings<(typeof FORGOT_KEYS)[number]> }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(forgotPasswordAction, {});
  if (s.ok) return <MailSent message={s.message} strings={strings} href="/forgot" />;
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
