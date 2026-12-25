"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ChevronDown, Users } from "lucide-react";
import { prefsCountAction, savePrefsAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { MARITAL, RELIGIONS, STATES, stateLabel } from "@/lib/fields";
import type { Key, Lang } from "@/lib/i18n-dict";
import { heightText } from "@/lib/i18n-labels";
import { trKeys } from "@/lib/i18n-client";

const AGES = Array.from({ length: 63 }, (_, i) => 18 + i);
// One-tap age ranges; the two dropdowns stay for anything else.
const PRESETS: [number, number][] = [[21, 25], [25, 30], [28, 33], [30, 35], [35, 45]];

export type PrefsDefaults = { ageMin: number; ageMax: number; religions: string[]; states: string[]; marital: string[];
  noManglik: boolean; minHeight: number | null; community: string; vegOnly: boolean };

export function PrefsForm({ d, fit, isMember, askManglik, lang, strings }: { d: PrefsDefaults; fit: number; isMember: boolean; /** Only where the family matches kundalis. */ askManglik: boolean; lang: Lang; strings: Partial<Record<Key, string>> }) {
  const t = trKeys<Key>(strings);
  const [s, action] = useActionState<FormState, FormData>(savePrefsAction, {});
  const key = useFormKey(s);
  // Live "how many people fit" while choosing (like a results count on a filter sheet), so nobody saves an empty search.
  const [count, setCount] = useState<number | null>(fit);
  const [counting, startCount] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const recount = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const f = form.current;
      if (f) startCount(async () => setCount(await prefsCountAction(new FormData(f))));
    }, 350);
  };
  // Save stays quiet until something changes (as on the profile form); leaving with changes asks first.
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const [range, setRange] = useState<[number, number]>([d.ageMin, d.ageMax]);
  // How many chips are ticked per group, so the "Any" chip can show as chosen when none are.
  const [picked, setPicked] = useState({ religions: d.religions.length, marital: d.marital.length, states: d.states.length });
  const readRange = () => {
    const f = form.current;
    if (!f) return;
    setRange([Number((f.elements.namedItem("ageMin") as HTMLSelectElement).value), Number((f.elements.namedItem("ageMax") as HTMLSelectElement).value)]);
    const n = (name: string) => f.querySelectorAll(`input[name="${name}"]:checked`).length;
    setPicked({ religions: n("religions"), marital: n("marital"), states: n("states") });
  };
  // "Any" clears the group: no pick means any religion / any marital status.
  const clearGroup = (name: "religions" | "marital") => {
    const f = form.current;
    if (!f) return;
    f.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((i) => { i.checked = false; });
    setPicked((p) => ({ ...p, [name]: 0 }));
    setDirty(true);
    recount();
  };
  const anyChip = (name: "religions" | "marital") => (
    <button type="button" onClick={() => clearGroup(name)} aria-pressed={picked[name] === 0}
      className="chip chip-check aria-pressed:bg-rose-soft aria-pressed:border-rose aria-pressed:text-rose-ink">
      {t("browse.any")}
    </button>
  );
  const preset = ([a, b]: [number, number]) => {
    const f = form.current;
    if (!f) return;
    (f.elements.namedItem("ageMin") as HTMLSelectElement).value = String(a);
    (f.elements.namedItem("ageMax") as HTMLSelectElement).value = String(b);
    setRange([a, b]);
    setDirty(true);
    recount();
  };
  const fitText = count === null ? t("err.ages") : count === 0 ? t("pr.fit0") : count === 1 ? t("pr.fit1") : t("pr.fitN", { n: count });
  return (
    <form key={key} ref={form} action={action} onChange={() => { readRange(); recount(); setDirty(true); }} onSubmit={() => setDirty(false)} className="grid gap-8">
      {s.message && <p className="notice notice-ok" role="status">{s.message}</p>}

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-2">{t("pr.age")}</legend>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <div className="field">
            <label htmlFor="ageMin">{t("pr.from")}</label>
            <select id="ageMin" name="ageMin" className="input" defaultValue={d.ageMin}>
              {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ageMax">{t("pr.to")}</label>
            <select id="ageMax" name="ageMax" className="input" defaultValue={d.ageMax} aria-invalid={!!s.errors?.ageMax}>
              {AGES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("pr.quickAge")}>
          {PRESETS.map(([a, b]) => (
            <button key={a} type="button" onClick={() => preset([a, b])} aria-pressed={range[0] === a && range[1] === b}
              className="chip chip-sm aria-pressed:bg-rose-soft aria-pressed:border-rose aria-pressed:text-rose-ink">
              {a}–{b}
            </button>
          ))}
        </div>
        {s.errors?.ageMax && <p className="error">{s.errors.ageMax}</p>}
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-1">{t("pr.religion")}</legend>
        <div className="flex flex-wrap gap-2">
          {anyChip("religions")}
          {RELIGIONS.map((r) => (
            <label key={r} className="chip chip-check">
              <input type="checkbox" name="religions" value={r} defaultChecked={d.religions.includes(r)} />
              {t(`rel.${r}` as Key)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-1">{t("pr.marital")}</legend>
        {!isMember && <p className="hint">{t("pr.onceMember").trim()}</p>}
        <div className="flex flex-wrap gap-2">
          {anyChip("marital")}
          {MARITAL.map((m) => (
            <label key={m.value} className="chip chip-check">
              <input type="checkbox" name="marital" value={m.value} defaultChecked={d.marital.includes(m.value)} />
              {t(`opt.${m.value}` as Key)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-1">{t("pr.more")}</legend>
        {!isMember && <p className="hint">{t("pr.onceMember").trim()}</p>}
        {askManglik && <label className="chip chip-check w-fit">
          <input type="checkbox" name="noManglik" value="1" defaultChecked={d.noManglik} />
          {t("pr.noManglik")}
        </label>}
        <label className="chip chip-check w-fit">
          <input type="checkbox" name="vegOnly" value="1" defaultChecked={d.vegOnly} />
          {t("pr.vegOnly")}
        </label>
        <div className="field max-w-xs">
          <label htmlFor="minHeight">{t("browse.minHeight")}</label>
          <select id="minHeight" name="minHeight" className="input" defaultValue={d.minHeight ? String(d.minHeight) : ""}>
            <option value="">{t("browse.any")}</option>
            {[150, 155, 160, 165, 170, 175, 180].map((h) => <option key={h} value={h}>{heightText(t, h, false)}</option>)}
          </select>
        </div>
        <div className="field max-w-xs">
          <label htmlFor="community">{t("browse.community")}</label>
          <input id="community" name="community" className="input" defaultValue={d.community} placeholder={t("browse.communityPh")} maxLength={40} autoComplete="off" />
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-lg font-semibold mb-1">{t("pr.where")}</legend>
        <details open={d.states.length > 0} className="group">
          <summary className="chip w-fit cursor-pointer list-none gap-1.5 [&::-webkit-details-marker]:hidden">
            {picked.states ? (picked.states === 1 ? t("pr.state1") : t("pr.stateN", { n: picked.states })) : t("pr.anywhere")}
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="flex flex-wrap gap-2 mt-3">
            {STATES.map((st) => (
              <label key={st} className="chip chip-check chip-sm">
                <input type="checkbox" name="states" value={st} defaultChecked={d.states.includes(st)} />
                {stateLabel(lang, st)}
              </label>
            ))}
          </div>
        </details>
      </fieldset>

      <div className="grid gap-4">
        <p role="status" aria-live="polite" aria-busy={counting} data-fit={count ?? ""}
           className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold transition-opacity ${!count ? "bg-bad-soft text-bad" : "bg-rose-soft text-rose-ink"} ${counting ? "opacity-60" : ""}`}>
          <Users className="size-4 shrink-0" aria-hidden="true" />
          <span>{fitText}</span>{counting && <span className="sr-only">{t("pr.fitCheck")}</span>}
        </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SubmitButton className={`btn ${dirty ? "btn-primary" : "btn-secondary"}`} pending={t("common.saving")}>{t("pr.save")}</SubmitButton>
        {dirty && <span className="text-sm text-muted" role="status">{t("ed.unsaved")}</span>}
      </div>
      </div>
    </form>
  );
}
