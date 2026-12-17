"use client";

import { useActionState } from "react";
import { resetPasswordAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PasswordField } from "@/components/password-field";
import { translator, type Lang } from "@/lib/i18n-dict";

export function ResetForm({ lang, token }: { lang: Lang; token?: string }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(resetPasswordAction, {});
  return (
    <form action={action} className="grid gap-5">
      {token && <input type="hidden" name="token" value={token} />}
      {s.errors?.form && <p className="notice notice-bad" role="alert">{s.errors.form}</p>}
      <div className="field">
        <label htmlFor="password">{t("rp.new")}</label>
        <PasswordField lang={lang} autoComplete="new-password" invalid={!!s.errors?.password} rules />
        {s.errors?.password && <p className="error">{s.errors.password}</p>}
      </div>
      <SubmitButton className="btn btn-primary btn-lg w-full" pending={t("common.saving")}>{t("rp.submit")}</SubmitButton>
    </form>
  );
}
