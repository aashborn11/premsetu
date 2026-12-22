"use client";

import { useActionState } from "react";
import { deleteAccountAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { tr, type Strings } from "@/lib/i18n-client";
import type { DELETE_KEYS } from "@/lib/i18n-keys";

export function DeleteForm({ strings }: { strings: Strings<(typeof DELETE_KEYS)[number]> }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(deleteAccountAction, {});
  return (
    <form action={action} className="grid gap-3">
      <div className="field">
        <label htmlFor="confirm">{t("ac.type")}</label>
        <input id="confirm" name="confirm" className="input max-w-xs" autoComplete="off" aria-invalid={!!s.errors?.confirm} />
        {s.errors?.confirm && <p className="error">{s.errors.confirm}</p>}
      </div>
      <div className="field">
        <label htmlFor="del-current">{t("cp.current")}</label>
        <input id="del-current" name="current" type="password" className="input max-w-xs" autoComplete="current-password" required
          aria-invalid={!!s.errors?.current} {...(s.errors?.current ? { "aria-describedby": "del-current-err" } : {})} />
        {s.errors?.current && <p id="del-current-err" className="error">{s.errors.current}</p>}
      </div>
      <SubmitButton className="btn btn-danger justify-self-start" pending={t("ac.deleting")}>{t("ac.deleteBtn")}</SubmitButton>
    </form>
  );
}
