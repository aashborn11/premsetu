"use client";

import { useActionState } from "react";
import { changePasswordAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PasswordField } from "@/components/password-field";
import { useFormKey } from "@/components/use-form-key";
import { translator, type Lang } from "@/lib/i18n-dict";

export function PasswordForm({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(changePasswordAction, {});
  const key = useFormKey(s);
  return (
    <form key={s.ok ? key : undefined} action={action} className="grid gap-4">
      <div className="field">
        <label htmlFor="current">{t("cp.current")}</label>
        <input id="current" name="current" type="password" className="input" autoComplete="current-password" required
          aria-invalid={!!s.errors?.current || undefined} aria-describedby={s.errors?.current ? "current-err" : undefined} />
        {s.errors?.current && <p id="current-err" className="error">{s.errors.current}</p>}
      </div>
      <div className="field">
        <label htmlFor="password">{t("rp.new")}</label>
        <PasswordField lang={lang} autoComplete="new-password" invalid={!!s.errors?.password} rules />
        {s.errors?.password && <p className="error">{s.errors.password}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-secondary" pending={t("common.saving")}>{t("cp.submit")}</SubmitButton>
        {s.ok && <p className="text-ok text-sm font-semibold" role="status">{s.message}</p>}
      </div>
    </form>
  );
}
