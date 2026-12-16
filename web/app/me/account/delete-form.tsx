"use client";

import { useActionState } from "react";
import { deleteAccountAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { translator, type Lang } from "@/lib/i18n-dict";

export function DeleteForm({ lang }: { lang: Lang }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(deleteAccountAction, {});
  return (
    <form action={action} className="grid gap-3">
      <div className="field">
        <label htmlFor="confirm">{t("ac.type")}</label>
        <input id="confirm" name="confirm" className="input max-w-xs" autoComplete="off" aria-invalid={!!s.errors?.confirm} />
        {s.errors?.confirm && <p className="error">{s.errors.confirm}</p>}
      </div>
      <SubmitButton className="btn btn-danger justify-self-start" pending={t("ac.deleting")}>{t("ac.deleteBtn")}</SubmitButton>
    </form>
  );
}
