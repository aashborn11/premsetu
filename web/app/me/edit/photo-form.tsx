"use client";

import { useActionState } from "react";
import { removePhotoAction, uploadPhotoAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PhotoPicker } from "@/components/photo-picker";
import type { Key } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";

export function PhotoForm({ hasPhoto, strings }: { hasPhoto: boolean; strings: Partial<Record<Key, string>> }) {
  const t = trKeys<Key>(strings);
  const [s, action] = useActionState<FormState, FormData>(uploadPhotoAction, {});
  return (
    <div className="grid gap-3">
      {(() => {
        const upload = (
      <form action={action} className="grid gap-3">
        <div className="field">
          <p className="label">{hasPhoto ? t("ed.newPhoto") : t("ed.addPhoto")}</p>
          <PhotoPicker id="photo" name="photo" strings={strings} invalid={!!s.errors?.photo} describedBy="photo-hint" />
          <p className="hint" id="photo-hint">{t("ed.photoHint")}</p>
          {s.errors?.photo && <p className="error">{s.errors.photo}</p>}
          {s.ok && !hasPhoto && <p className="text-ok text-sm" role="status">{s.message}</p>}
        </div>
        <SubmitButton className="btn btn-primary justify-self-start" pending={t("ed.uploading")}>{t("ed.upload")}</SubmitButton>
      </form>
        );
        // With a photo already up, the picker waits behind one button; without one it shows straight away.
        if (!hasPhoto) return upload;
        return (
          <>
            {s.ok && <p className="text-ok text-sm" role="status">{s.message}</p>}
            <div className="flex flex-wrap items-start gap-2">
              <details open={!!s.errors?.photo} className="group grid gap-3 open:basis-full">
                <summary className="btn btn-secondary btn-sm w-fit list-none [&::-webkit-details-marker]:hidden group-open:hidden">{t("ed.changePhoto")}</summary>
                {upload}
              </details>
              <form action={removePhotoAction}>
                <SubmitButton className="btn btn-quiet btn-sm" pending={t("common.removing")}>{t("ed.removePhoto")}</SubmitButton>
              </form>
            </div>
          </>
        );
      })()}
    </div>
  );
}
