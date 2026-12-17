"use client";

import { useActionState } from "react";
import { removePhotoAction, uploadPhotoAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { PhotoPicker } from "@/components/photo-picker";
import { translator, type Lang } from "@/lib/i18n-dict";

export function PhotoForm({ hasPhoto, lang }: { hasPhoto: boolean; lang: Lang }) {
  const t = translator(lang);
  const [s, action] = useActionState<FormState, FormData>(uploadPhotoAction, {});
  return (
    <div className="grid gap-3">
      <form action={action} className="grid gap-3">
        <div className="field">
          <p className="label">{hasPhoto ? t("ed.newPhoto") : t("ed.addPhoto")}</p>
          <PhotoPicker id="photo" name="photo" lang={lang} invalid={!!s.errors?.photo} describedBy="photo-hint" />
          <p className="hint" id="photo-hint">{t("ed.photoHint")}</p>
          {s.errors?.photo && <p className="error">{s.errors.photo}</p>}
          {s.ok && <p className="text-ok text-sm" role="status">{s.message}</p>}
        </div>
        <SubmitButton className="btn btn-primary justify-self-start" pending={t("ed.uploading")}>{t("ed.upload")}</SubmitButton>
      </form>
      {hasPhoto && (
        <form action={removePhotoAction}>
          <SubmitButton className="btn btn-quiet" pending={t("common.removing")}>{t("ed.removePhoto")}</SubmitButton>
        </form>
      )}
    </div>
  );
}
