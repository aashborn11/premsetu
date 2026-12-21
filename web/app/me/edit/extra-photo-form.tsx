"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { uploadExtraPhotoAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PhotoPicker } from "@/components/photo-picker";
import type { Key } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";

export function ExtraPhotoForm({ strings, full }: { strings: Partial<Record<Key, string>>; full: boolean }) {
  const t = trKeys<Key>(strings);
  const [s, action] = useActionState<FormState, FormData>(uploadExtraPhotoAction, {});
  if (full) return <p className="hint basis-full">{t("ed.moreFull")}</p>;
  return (
    <>
      {s.ok && <p className="text-ok text-sm basis-full" role="status">{s.message}</p>}
      <details open={!!s.errors?.extra} className="group open:basis-full">
        <summary className="grid h-24 w-24 cursor-pointer list-none place-content-center justify-items-center gap-1 rounded-[10px] border-2 border-dashed border-line text-muted hover:border-rose hover:text-rose-ink group-open:hidden [&::-webkit-details-marker]:hidden">
          <Plus className="size-6" aria-hidden="true" />
          <span className="text-xs font-medium">{t("ed.uploadMore")}</span>
        </summary>
        <form action={action} className="grid gap-3">
          <div className="field">
            <p className="label">{t("ed.addMore")}</p>
            <PhotoPicker id="extra" name="extra" strings={strings} invalid={!!s.errors?.extra} describedBy={s.errors?.extra ? "extra-err" : undefined} />
            {s.errors?.extra && <p id="extra-err" className="error">{s.errors.extra}</p>}
          </div>
          <SubmitButton className="btn btn-secondary justify-self-start" pending={t("ed.uploading")}>{t("ed.uploadMore")}</SubmitButton>
        </form>
      </details>
    </>
  );
}
