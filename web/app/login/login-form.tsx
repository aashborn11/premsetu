"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PasswordField } from "@/components/password-field";
import { translator, type Lang } from "@/lib/i18n-dict";

export function LoginForm({ next, lang }: { next: string; lang: Lang }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(loginAction, {});
  const v = s.values ?? {};
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="next" value={next} />
      {s.errors?.form && <p className="notice notice-bad" role="alert">{s.errors.form}</p>}
      <div className="field">
        <label htmlFor="email">{t("login.email")}</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={v.email} required aria-invalid={!!s.errors?.email} />
        {s.errors?.email && <p className="error">{s.errors.email}</p>}
      </div>
      <div className="field">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="password">{t("login.password")}</label>
          <Link href="/forgot" className="text-sm font-semibold">{t("fp.link")}</Link>
        </div>
        <PasswordField lang={lang} autoComplete="current-password" invalid={!!s.errors?.password} />
        {s.errors?.password && <p className="error">{s.errors.password}</p>}
      </div>
      <SubmitButton className="btn btn-primary btn-lg w-full" pending={t("login.pending")}>{t("login.submit")}</SubmitButton>
      <p className="text-center text-muted">{t("login.new")} <Link href="/register">{t("reg.title")}</Link></p>
    </form>
  );
}
