"use client";

import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import { translator, type Lang } from "@/lib/i18n-dict";

/**
 * A file input that looks like a drop zone and shows the chosen photo before upload.
 * The real <input type=file> stays in the form (visually hidden, still focusable), so the
 * upload is the same plain form post as before.
 */
export function PhotoPicker({ id, name, lang, invalid, describedBy }: {
  id: string;
  name: string;
  lang: Lang;
  invalid?: boolean;
  describedBy?: string;
}) {
  const t = translator(lang);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  return (
    <label
      htmlFor={id}
      className="relative flex items-center gap-4 cursor-pointer rounded-2xl border-2 border-dashed border-line-strong bg-page p-4 transition-colors hover:border-rose hover:bg-blush has-[input:focus-visible]:outline has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-rose"
    >
      <input
        id={id}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          setPreview(f ? { url: URL.createObjectURL(f), name: f.name } : null);
        }}
      />
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local preview (blob:), never uploaded from here
        <img src={preview.url} alt="" className="size-16 rounded-xl object-cover shrink-0" />
      ) : (
        <span className="grid place-items-center size-16 rounded-xl bg-rose-soft text-rose shrink-0" aria-hidden="true"><ImagePlus size={26} /></span>
      )}
      <span className="grid gap-0.5 min-w-0">
        <span className="font-bold truncate">{preview ? t("ed.chosen", { name: preview.name }) : t("ed.pick")}</span>
        {!preview && <span className="text-sm text-muted hidden sm:block">{t("ed.pickOr")}</span>}
      </span>
    </label>
  );
}
