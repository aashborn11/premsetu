"use client";

import { useActionState } from "react";
import { removePhotoAction, uploadPhotoAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";

export function PhotoForm({ hasPhoto }: { hasPhoto: boolean }) {
  const [s, action] = useActionState<FormState, FormData>(uploadPhotoAction, {});
  return (
    <div className="grid gap-3">
      <form action={action} className="grid gap-3">
        <div className="field">
          <label htmlFor="photo">{hasPhoto ? "Choose a new photo" : "Add a photo"}</label>
          <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input py-2" aria-invalid={!!s.errors?.photo} />
          <p className="hint">A clear, recent photo of your face. JPG, PNG or WebP, up to 5 MB. Only members see it.</p>
          {s.errors?.photo && <p className="error">{s.errors.photo}</p>}
          {s.ok && <p className="text-ok text-sm" role="status">{s.message}</p>}
        </div>
        <SubmitButton className="btn btn-secondary justify-self-start" pending="Uploading…">Upload photo</SubmitButton>
      </form>
      {hasPhoto && (
        <form action={removePhotoAction}>
          <SubmitButton className="btn btn-quiet" pending="Removing…">Remove photo</SubmitButton>
        </form>
      )}
    </div>
  );
}
