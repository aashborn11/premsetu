"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowRight, PenLine } from "lucide-react";
import { saveStepAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { ContactWarning, useContactCheck } from "@/components/contact-warning";
import { fillField, fillState, HeightSelect, Quick } from "@/components/form-bits";
import { DIETS, FAMILY, HABITS, MARITAL, MOVES, RELIGIONS } from "@/lib/fields";
import type { Step } from "@/lib/start-steps";
import type { Key } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";

const COUNTS = ["0", "1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n }));
const STUDIES = ["12th", "Diploma", "B.A.", "B.Com", "B.Sc", "B.Tech", "B.Ed", "MBBS", "LLB", "CA", "M.A.", "M.Sc", "M.Tech", "MBA", "PhD"];

type Option = { value: string; label: string };

/** One screen of the guided profile. Every screen is a plain form: it saves and moves on, with or without JavaScript. */
export function StepForm({ step, v: saved, self, cities, states, stateList, tongues, jobs, draft, back, skip, strings }: {
  step: Exclude<Step, "photo">;
  v: Record<string, string>;
  /** Filled in by the person themselves (or by family about them). */
  self: boolean;
  cities: string[];
  /** Town → state, for the towns we know. */
  states: Record<string, string>;
  stateList: Option[];
  tongues: Option[];
  jobs: { all: string[]; quick: Option[] };
  /** A first "about" text made from the answers so far. */
  draft: string;
  /** Came from the last page to change one thing: go back there. */
  back: boolean;
  skip: string;
  strings: Partial<Record<Key, string>>;
}) {
  const t = trKeys<Key>(strings);
  const [s, action] = useActionState<FormState, FormData>(saveStepAction, {});
  const formKey = useFormKey(s);
  const v = { ...saved, ...(s.values ?? {}) };
  const err = (k: string) => s.errors?.[k];
  const inv = (k: string) => (err(k) ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});
  const box = useRef<HTMLFormElement>(null);
  // An error is no use below the fold: put the first one in view.
  useEffect(() => {
    if (s.errors) (box.current?.querySelector("[aria-invalid=true]") as HTMLElement | null)?.focus();
  }, [s]);
  const errLine = (k: string) => (err(k) ? <p id={`${k}-err`} className="error">{err(k)}</p> : null);
  const opts = (list: readonly { value: string }[], prefix: string): Option[] => list.map((o) => ({ value: o.value, label: t(`${prefix}${o.value}` as Key) }));

  const text = (k: string, label: string, o: { ph?: string; hint?: string; mode?: "numeric"; list?: readonly string[]; onInput?: (x: string) => void; after?: React.ReactNode } = {}) => (
    <div className="field">
      <label htmlFor={k}>{label}</label>
      <input id={k} name={k} className="input text-lg" inputMode={o.mode} defaultValue={v[k] ?? ""} placeholder={o.ph} autoComplete="off" list={o.list ? `${k}-list` : undefined}
        onInput={o.onInput && ((e) => o.onInput!(e.currentTarget.value))} {...inv(k)} />
      {o.list && <datalist id={`${k}-list`}>{o.list.map((x) => <option key={x} value={x} />)}</datalist>}
      {errLine(k)}
      {o.hint && <p className="hint">{o.hint}</p>}
      {o.after}
    </div>
  );
  const chips = (k: string, label: string, list: Option[]) => (
    <fieldset className="grid gap-2.5" {...inv(k)}>
      <legend className="label mb-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {list.map((o) => (
          <label key={o.value} className="chip"><input type="radio" name={k} value={o.value} defaultChecked={(v[k] ?? "") === o.value} />{o.label}</label>
        ))}
      </div>
      {errLine(k)}
    </fieldset>
  );

  // The state follows the town until the family picks a state themselves.
  const own = useRef(!!v.state);
  const [filled, setFilled] = useState(false);
  const [bad, checkAbout] = useContactCheck(v.about ?? "");
  const [hasAbout, setHasAbout] = useState(!!v.about);
  const [drafted, setDrafted] = useState(false);

  return (
    <form ref={box} key={formKey} action={action} className="grid gap-7" noValidate>
      <input type="hidden" name="step" value={step} />
      {back && <input type="hidden" name="then" value="done" />}
      {s.message && <p className="notice notice-bad" role="alert">{s.message}</p>}

      {step === "body" && <>
        <div className="field max-w-xs">
          <label htmlFor="heightCm">{t("gs.height")}</label>
          <HeightSelect value={v.heightCm ?? ""} empty={t("gs.heightPick")} ftIn={t("p.ftIn")} {...inv("heightCm")} />
          {errLine("heightCm")}
        </div>
        {chips("maritalStatus", t("gs.married"), opts(MARITAL, "opt."))}
      </>}

      {step === "faith" && <>
        {chips("religion", t("p.religion"), RELIGIONS.map((r) => ({ value: r, label: t(`rel.${r}` as Key) })))}
        {text("motherTongue", t("p.tongue"), { list: tongues.map((x) => x.label), after: <Quick to="motherTongue" items={tongues.slice(0, 11)} label={t("p.tongue")} /> })}
        {text("community", t("gs.community"), { hint: t("gs.communityHint") })}
      </>}

      {step === "home" && <>
        {text("city", t("ed.city"), { ph: "Meerut", list: cities, onInput: (x) => setFilled(fillState(x, states, own)) })}
        <div className="field">
          <label htmlFor="state">{t("browse.state")}</label>
          <select id="state" name="state" className="input text-lg" defaultValue={v.state ?? ""} onChange={(e) => { own.current = !!e.currentTarget.value; setFilled(false); }} {...inv("state")}>
            <option value="">{t("ed.chooseState")}</option>
            {stateList.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {errLine("state")}
          <p className="hint" role="status">{filled ? t("gs.stateFilled") : ""}</p>
        </div>
        {chips("moves", t(self ? "ed.movesMe" : "ed.moves"), MOVES.map((x) => ({ value: x, label: t(`mv.${x}`) })))}
      </>}

      {step === "work" && <>
        {text("profession", t("p.work"), { ph: t("ed.workPh"), list: jobs.all, after: <Quick to="profession" items={jobs.quick} label={t("p.work")} /> })}
        {text("education", t("ed.edu"), { after: <Quick to="education" items={STUDIES.map((x) => ({ value: x, label: x }))} label={t("ed.edu")} /> })}
        {text("annualIncomeLakh", t("gs.income"), { mode: "numeric", ph: "8", hint: t("gs.incomeHint") })}
      </>}

      {step === "family" && <>
        {chips("familyType", t("p.family"), opts(FAMILY, "opt."))}
        <div className="grid gap-5 sm:grid-cols-2">
          {text("fatherWork", t("ed.fatherWork"), { ph: t("ed.fatherPh"), list: jobs.all })}
          {text("motherWork", t("ed.motherWork"), { ph: t("ed.motherPh"), list: jobs.all })}
        </div>
        {chips("brothers", t("ed.brothers"), COUNTS)}
        {chips("sisters", t("ed.sisters"), COUNTS)}
      </>}

      {step === "habits" && <>
        {chips("diet", t("p.diet"), opts(DIETS, "opt."))}
        {chips("smokes", t(self ? "ed.smokesMe" : "ed.smokes"), HABITS.map((x) => ({ value: x, label: t(`hb.${x}`) })))}
        {chips("drinks", t(self ? "ed.drinksMe" : "ed.drinks"), HABITS.map((x) => ({ value: x, label: t(`hb.${x}`) })))}
      </>}

      {step === "about" && (
        <div className="field">
          <label htmlFor="about" className="sr-only">{t("ed.aboutYou")}</label>
          <textarea id="about" name="about" rows={7} maxLength={1200} className="input font-words text-xl leading-relaxed" defaultValue={v.about ?? ""} placeholder={t("ed.aboutPh")}
            onInput={(e) => { checkAbout(e.currentTarget.value); setHasAbout(!!e.currentTarget.value.trim()); }} {...inv("about")} />
          {errLine("about")}
          <ContactWarning show={bad && !err("about")} id="about-live" text={t("err.contact")} />
          {draft && !hasAbout && (
            <button type="button" className="btn btn-secondary btn-wrap justify-self-start" onClick={() => { fillField("about", draft); setDrafted(true); document.getElementById("about")?.focus(); }}>
              <PenLine size={17} aria-hidden="true" />{t("gs.draft")}
            </button>
          )}
          <p className="hint" role="status">{drafted ? t("gs.drafted") : t("ed.aboutHint")}</p>
          <div className="flex flex-wrap gap-1.5 pt-1" aria-label={t("ed.aboutStart")} role="group">
            {(self ? ["ed.ab1", "ed.ab3", "ed.ab4"] as const : ["ed.abf3", "ed.abf4"] as const).map((k) => (
              <button key={k} type="button" className="chip chip-sm" onClick={() => {
                const el = document.getElementById("about") as HTMLTextAreaElement | null;
                if (!el) return;
                fillField("about", `${el.value.trim()} ${t(k)} `.trimStart().slice(0, 1200));
                el.focus();
              }}>+ {t(k)}…</button>
            ))}
          </div>
        </div>
      )}

      <div className="start-bar">
        <Link href={skip} className="btn btn-quiet" prefetch={false}>{t("gs.skip")}</Link>
        <SubmitButton className="btn btn-primary btn-lg flex-1 sm:flex-none sm:min-w-44" pending={t("common.saving")}>{t(back ? "gs.save" : "gs.next")}<ArrowRight size={18} aria-hidden="true" /></SubmitButton>
      </div>
    </form>
  );
}
