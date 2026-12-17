"use client";

import { useActionState } from "react";
import { uploadExtraPhotoAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { translator, type Lang } from "@/lib/i18n-dict";

export function ExtraPhotoForm({ lang, full }: { lang: Lang; full: boolean }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(uploadExtraPhotoAction, {});
  if (full) return <p className="hint">{t("ed.moreFull")}</p>;
  return (
    <form action={action} className="grid gap-3">
      <div className="field">
        <label htmlFor="extra">{t("ed.addMore")}</label>
        <input id="extra" name="extra" type="file" accept="image/jpeg,image/png,image/webp" className="input py-2"
          aria-invalid={!!s.errors?.extra} aria-describedby={s.errors?.extra ? "extra-err" : undefined} />
        {s.errors?.extra && <p id="extra-err" className="error">{s.errors.extra}</p>}
        {s.ok && <p className="text-ok text-sm" role="status">{s.message}</p>}
      </div>
      <SubmitButton className="btn btn-secondary justify-self-start" pending={t("ed.uploading")}>{t("ed.uploadMore")}</SubmitButton>
    </form>
  );
}
