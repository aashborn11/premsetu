"use client";

import { useActionState } from "react";
import { claimUpiAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { tr, type Strings } from "@/lib/i18n-client";
import type { UPI_KEYS } from "@/lib/i18n-keys";

export function UpiForm({ strings, product }: { strings: Strings<(typeof UPI_KEYS)[number]>; product: string }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(claimUpiAction, {});
  if (s.ok) return <p className="notice notice-ok" role="status">{s.message}</p>;
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="product" value={product} />
      <div className="field">
        <label htmlFor="utr">{t("mem.utr")}</label>
        <input
          id="utr" name="utr" className="input max-w-xs" inputMode="numeric" autoComplete="off"
          maxLength={30} defaultValue={s.values?.utr ?? ""} aria-describedby="utr-hint"
          aria-invalid={s.errors?.utr ? true : undefined}
        />
        <p id="utr-hint" className="hint">{t("mem.utrHint")}</p>
        {s.errors?.utr && <p className="error" role="alert">{s.errors.utr}</p>}
      </div>
      <SubmitButton className="btn btn-primary btn-wrap justify-self-start" pending={t("common.sending")}>{t("mem.utrSend")}</SubmitButton>
    </form>
  );
}
