"use client";

import { useActionState } from "react";
import { resetPasswordAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PasswordField } from "@/components/password-field";
import { tr, type Strings } from "@/lib/i18n-client";
import type { RESET_KEYS } from "@/lib/i18n-keys";

export function ResetForm({ strings, token }: { strings: Strings<(typeof RESET_KEYS)[number]>; token?: string }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(resetPasswordAction, {});
  return (
    <form action={action} className="grid gap-5">
      {token && <input type="hidden" name="token" value={token} />}
      {s.errors?.form && <p className="notice notice-bad" role="alert">{s.errors.form}</p>}
      <div className="field">
        <label htmlFor="password">{t("rp.new")}</label>
        <PasswordField s={strings} autoComplete="new-password" invalid={!!s.errors?.password} rules />
        {s.errors?.password && <p className="error">{s.errors.password}</p>}
      </div>
      <SubmitButton className="btn btn-primary btn-lg w-full" pending={t("common.saving")}>{t("rp.submit")}</SubmitButton>
    </form>
  );
}
