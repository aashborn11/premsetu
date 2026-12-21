"use client";

import { useActionState, useState } from "react";
import { saveBirthAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import type { Lang } from "@/lib/i18n-dict";
import { tr, type Strings } from "@/lib/i18n-client";
import type { BIRTH_KEYS } from "@/lib/i18n-keys";
import { CITIES } from "@/lib/astro/cities";
import { Clock, MapPin, Lock } from "lucide-react";

export function BirthForm({ lang, strings, time, place }: { lang: Lang; strings: Strings<(typeof BIRTH_KEYS)[number]>; time: string | null; place: string }) {
  const t = tr(strings);
  const [s, action] = useActionState<FormState, FormData>(saveBirthAction, {});
  const [unknown, setUnknown] = useState(s.values ? s.values.unknown === "on" : time === null && place !== "");
  const cities = [...CITIES].sort((a, b) => (lang === "hi" ? a.hi.localeCompare(b.hi, "hi") : a.name.localeCompare(b.name)));
  return (
    <form action={action} className="grid gap-5" noValidate>
      <div className="field">
        <label htmlFor="time" className="flex items-center gap-2"><Clock size={17} className="text-rose" aria-hidden="true" />{t("kd.time")}</label>
        <input id="time" name="time" type="time" className="input max-w-[12rem] text-lg" disabled={unknown}
          defaultValue={s.values?.time ?? time ?? ""} aria-invalid={s.errors?.time ? true : undefined} aria-describedby={s.errors?.time ? "time-err" : undefined} />
        <label className="flex items-center gap-2 font-normal text-sm mt-1">
          <input type="checkbox" name="unknown" className="size-4" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} />{t("kd.timeUnknown")}
        </label>
        {s.errors?.time && <p id="time-err" className="error" role="alert">{s.errors.time}</p>}
      </div>
      <div className="field">
        <label htmlFor="place" className="flex items-center gap-2"><MapPin size={17} className="text-rose" aria-hidden="true" />{t("kd.place")}</label>
        <select id="place" name="place" className="input text-lg" defaultValue={s.values?.place ?? place} aria-describedby="place-hint">
          <option value="" disabled>—</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{lang === "hi" ? c.hi : c.name}</option>)}
        </select>
        <p id="place-hint" className="hint">{t("kd.placeHint")}</p>
        {s.errors?.place && <p className="error" role="alert">{s.errors.place}</p>}
      </div>
      <SubmitButton className="btn btn-primary btn-lg w-full sm:w-auto" pending={t("common.sending")}>{t("kd.save")}</SubmitButton>
      <p className="hint flex items-center gap-1.5"><Lock size={14} aria-hidden="true" />{t("kd.private")}</p>
    </form>
  );
}
