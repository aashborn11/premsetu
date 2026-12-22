"use client";

import { useActionState } from "react";
import { signOutOthersAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { tr, type Strings } from "@/lib/i18n-client";
import type { SIGN_OUT_OTHERS_KEYS } from "@/lib/i18n-keys";

/** One tap ends every other signed-in phone or computer, for a lost phone or a shared computer. */
export function SignOutOthers({ strings }: { strings: Strings<(typeof SIGN_OUT_OTHERS_KEYS)[number]> }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(signOutOthersAction, {});
  return (
    <form action={action} className="grid gap-2 border-t border-line pt-4">
      <p className="text-sm text-muted">{t("so.hint")}</p>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-secondary" pending={t("common.saving")}>{t("so.btn")}</SubmitButton>
        {s.ok && <p className="text-ok text-sm font-semibold" role="status">{s.message}</p>}
      </div>
    </form>
  );
}
