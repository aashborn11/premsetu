"use client";

import { TONGUES } from "@/lib/tongues";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { saveProfileAction, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { useFormKey } from "@/components/use-form-key";
import { DIETS, FAMILY, HABITS, MANAGED_BY, MANGLIK, MARITAL, MOVES, RELIGIONS, stateLabel, stateOptions } from "@/lib/fields";
import type { Key, Lang } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";
import { usesKundali } from "@/lib/faith";
import { fillState, HeightSelect } from "@/components/form-bits";
import { ContactWarning, useContactCheck } from "@/components/contact-warning";

// Brothers and sisters: one tap each, 0 to 5.
const COUNTS = ["0", "1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n }));

export type ProfileDefaults = Record<string, string>;

export function ProfileForm({ d, lang, lists, states, strings }: { d: ProfileDefaults; lang: Lang; /** Suggestions while typing. */ lists: { city: string[]; work: string[] }; /** Town → state. */ states: Record<string, string>; strings: Partial<Record<Key, string>> }) {
  const t = trKeys<Key>(strings);
  const opts = (list: readonly { value: string }[], prefix: string) => list.map((o) => ({ value: o.value, label: t(`${prefix}${o.value}` as Key) }));
  const religions = RELIGIONS.map((r) => ({ value: r, label: t(`rel.${r}` as Key) }));
  const [s, action] = useActionState<FormState, FormData>(saveProfileAction, {});
  const formKey = useFormKey(s);
  // The save bar only follows you down the page once something has changed; leaving with unsaved
  // changes asks first (the browser's own prompt).
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  // The state follows a town we know, unless one is already chosen.
  const own = useRef(!!d.state);
  const [aboutBad, checkAbout] = useContactCheck(s.values?.about ?? d.about ?? "");
  const v = { ...d, ...(s.values ?? {}) };
  // Manglik is only asked where families match kundalis (or where it was answered before).
  const [faith, setFaith] = useState(v.religion ?? "");
  const askManglik = usesKundali(faith, v.manglik === "yes" || v.manglik === "no");
  // Written by the person themselves, or by family about them: the sentence starters follow.
  const self = (v.managedBy ?? "self") === "self";
  const err = (k: string) => s.errors?.[k];
  const inv = (k: string) => (err(k) ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});
  // Every section folds shut once filled in. One opens when it has an error or a required field is empty.
  const NEEDED = ["fullName", "religion", "motherTongue", "city", "state", "education", "profession", "heightCm", "about"];
  // Only the first section with something still needed opens (and any with an error), so the form starts short;
  // the to-do chips at the top open the others.
  const ORDER = [["fullName", "phone", "maritalStatus", "heightCm", "managedBy"], ["religion", "community", "motherTongue", "diet", "manglik"],
    ["city", "state"], ["education", "profession", "annualIncomeLakh"], ["about"]];
  const firstNeeded = ORDER.find((ks) => ks.some((k) => NEEDED.includes(k) && !(v[k] ?? "").trim()))?.[0];
  const openIf = (keys: string[]) => keys.some((k) => err(k)) || keys[0] === firstNeeded;
  const pick = (list: readonly { value: string; label: string }[], k: string) => list.find((o) => o.value === v[k])?.label ?? "";
  const sum = (...parts: string[]) => parts.map((x) => x.trim()).filter(Boolean).join(" · ");
  // The to-do chips at the top link to fields by id: open the section around the target first.
  useEffect(() => {
    const openFor = (hash: string) => {
      const el = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      const d = el?.closest("details");
      if (d && !d.open) d.open = true;
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='#']");
      if (a) openFor(a.getAttribute("href") ?? "");
    };
    openFor(location.hash);
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  const E = ({ k }: { k: string }) => (err(k) ? <p id={`${k}-err`} className="error">{err(k)}</p> : null);

  const text = (k: string, lab: string, opts: { hint?: string; ph?: string; type?: string; mode?: "numeric" | "tel"; list?: readonly string[]; onInput?: (x: string) => void } = {}) => (
    <div className="field">
      <label htmlFor={k}>{lab}</label>
      <input id={k} name={k} type={opts.type ?? "text"} inputMode={opts.mode} className="input" defaultValue={v[k] ?? ""} placeholder={opts.ph} list={opts.list ? `${k}-list` : undefined}
        onInput={opts.onInput && ((e) => opts.onInput!(e.currentTarget.value))} {...inv(k)} />
      {opts.list && <datalist id={`${k}-list`}>{opts.list.map((o) => <option key={o} value={o} />)}</datalist>}
      {opts.hint && <p className="hint">{opts.hint}</p>}
      <E k={k} />
    </div>
  );
  const select = (k: string, lab: string, options: readonly { value: string; label: string }[] | readonly string[], any = t("ed.noSay")) => (
    <div className="field">
      <label htmlFor={k}>{lab}</label>
      <select id={k} name={k} className="input" defaultValue={v[k] ?? ""} {...inv(k)}>
        {any && <option value="">{any}</option>}
        {options.map((o) => (typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
      <E k={k} />
    </div>
  );

  // Short lists are one tap each instead of a dropdown. "" is "prefer not to say" where that is allowed.
  const chips = (k: string, lab: string, options: readonly { value: string; label: string }[], any: string | null = t("ed.noSay")) => (
    <fieldset className="grid gap-2 sm:col-span-2" {...(err(k) ? { "aria-describedby": `${k}-err` } : {})}>
      <legend className="label mb-1">{lab}</legend>
      <div className="flex flex-wrap gap-2">
        {[...options, ...(any ? [{ value: "", label: any }] : [])].map((o) => (
          <label key={o.value || "none"} className="chip chip-sm">
            <input type="radio" name={k} value={o.value} defaultChecked={(v[k] || (any === null ? options[0]?.value : "") || "") === o.value} />
            {o.label}
          </label>
        ))}
      </div>
      <E k={k} />
    </fieldset>
  );

  return (
    <form key={formKey} action={action} className="grid gap-8" onChange={(e) => { setDirty(true); const el: EventTarget = e.target; if (el instanceof HTMLSelectElement && el.name === "religion") setFaith(el.value); }} onInput={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {s.message && <p className={`notice ${s.ok ? "notice-ok" : "notice-bad"}`} role="status">{s.message}</p>}
      {s.errors && !s.ok && <p className="notice notice-bad" role="alert">{t("ed.check")}</p>}

      <div className="grid gap-3">
      <Section title={t("ed.basics")} summary={sum(v.fullName ?? "", pick(opts(MARITAL, "opt."), "maritalStatus"))} empty={t("ed.notSet")} cols
        open={openIf(["fullName", "phone", "maritalStatus", "heightCm", "managedBy"])}>
        {text("fullName", t("ed.fullName"))}
        {text("phone", t("ed.phone"), { type: "tel", mode: "tel", hint: t("ed.phoneHint") })}
        {chips("maritalStatus", t("p.marital"), opts(MARITAL, "opt."), null)}
        <div className="field">
          <label htmlFor="heightCm">{t("gs.height")}</label>
          <HeightSelect value={v.heightCm ?? ""} empty={t("gs.heightPick")} ftIn={t("p.ftIn")} {...inv("heightCm")} />
          <E k="heightCm" />
        </div>
        {chips("managedBy", t("ed.createdBy"), opts(MANAGED_BY, "mb."), null)}
      </Section>

      <Section title={t("ed.relFam")} empty={t("ed.notSet")} cols
        summary={sum(pick(religions, "religion"), v.motherTongue ?? "", pick(opts(DIETS, "opt."), "diet"))}
        open={openIf(["religion", "community", "motherTongue", "diet", "manglik"])}>
        {select("religion", t("p.religion"), religions)}
        {text("community", t("ed.community"), { hint: t("ed.communityHint") })}
        {text("motherTongue", t("p.tongue"), { ph: "Hindi", list: TONGUES })}
        {chips("diet", t("p.diet"), opts(DIETS, "opt."))}
        {askManglik && <div id="manglik" className="sm:col-span-2 scroll-mt-32">{chips("manglik", t("p.manglik"), opts(MANGLIK, "opt."))}</div>}
      </Section>

      {/* All optional: folded shut, so a new profile's form stays short. */}
      <Section title={t("p.family")} empty={t("ed.notSet")} cols
        summary={sum(pick(opts(FAMILY, "opt."), "familyType"), v.fatherWork ?? "", v.motherWork ?? "")}
        open={["familyType", "fatherWork", "motherWork", "brothers", "sisters"].some((k) => !!err(k))}>
        {chips("familyType", t("p.family"), opts(FAMILY, "opt."))}
        {text("fatherWork", t("ed.fatherWork"), { ph: t("ed.fatherPh") })}
        {text("motherWork", t("ed.motherWork"), { ph: t("ed.motherPh") })}
        {chips("brothers", t("ed.brothers"), COUNTS)}
        {chips("sisters", t("ed.sisters"), COUNTS)}
      </Section>

      <Section id="habits" title={t("ed.habits")} empty={t("ed.notSet")} cols
        summary={sum(v.smokes ? `${t("p.smokes")}: ${t(`hb.${v.smokes}` as Key)}` : "", v.drinks ? `${t("p.drinks")}: ${t(`hb.${v.drinks}` as Key)}` : "", v.moves ? t(`mv.${v.moves}` as Key) : "")}
        open={["smokes", "drinks", "moves"].some((k) => !!err(k))}>
        {chips("smokes", t(self ? "ed.smokesMe" : "ed.smokes"), HABITS.map((x) => ({ value: x, label: t(`hb.${x}`) })))}
        {chips("drinks", t(self ? "ed.drinksMe" : "ed.drinks"), HABITS.map((x) => ({ value: x, label: t(`hb.${x}`) })))}
        {chips("moves", t(self ? "ed.movesMe" : "ed.moves"), MOVES.map((x) => ({ value: x, label: t(`mv.${x}`) })))}
      </Section>

      <Section title={t("ed.where")} empty={t("ed.notSet")} cols summary={sum(v.city ?? "", v.state ? stateLabel(lang, v.state) : "")} open={openIf(["city", "state"])}>
        {text("city", t("ed.city"), { ph: "Meerut", list: lists.city, onInput: (x) => { fillState(x, states, own); } })}
        {select("state", t("browse.state"), stateOptions(lang), t("ed.chooseState"))}
      </Section>

      <Section title={t("ed.eduWork")} empty={t("ed.notSet")} cols summary={sum(v.education ?? "", v.profession ?? "")}
        open={openIf(["education", "profession", "annualIncomeLakh"])}>
        {text("education", t("ed.edu"), { ph: t("ed.eduPh") })}
        {text("profession", t("p.work"), { ph: t("ed.workPh"), list: lists.work })}
        {text("annualIncomeLakh", t("ed.income"), { mode: "numeric", ph: "8", hint: t("ed.incomeHint") })}
      </Section>

      <Section title={self ? t("ed.aboutYou") : t("ed.aboutFor", { name: (v.fullName ?? "").split(" ")[0] ?? "" })} empty={t("ed.notSet")} summary={v.about ?? ""} open={openIf(["about"])}>
        <label htmlFor="about" className="sr-only">{self ? t("ed.aboutYou") : t("ed.aboutFor", { name: (v.fullName ?? "").split(" ")[0] ?? "" })}</label>
        <textarea id="about" name="about" className="input" maxLength={1200} defaultValue={v.about ?? ""} {...inv("about")}
          placeholder={t("ed.aboutPh")} onInput={(e) => checkAbout(e.currentTarget.value)} />
        {/* Tap to start a sentence: a blank box is the hardest part for many people. */}
        <div className="flex flex-wrap gap-1.5" aria-label={t("ed.aboutStart")} role="group">
          {(self ? ["ed.ab1", "ed.ab2", "ed.ab3", "ed.ab4"] as const : ["ed.abf1", "ed.abf2", "ed.abf3", "ed.abf4"] as const).map((k) => (
            <button key={k} type="button" className="chip chip-sm"
              onClick={() => {
                const el = document.getElementById("about") as HTMLTextAreaElement | null;
                if (!el) return;
                const start = t(k);
                el.value = (el.value.trim() ? `${el.value.trim()} ${start} ` : `${start} `).slice(0, 1200);
                el.focus();
                el.setSelectionRange(el.value.length, el.value.length);
                // Counts as typing: the form notices the change (unsaved warning) and the contact check runs.
                el.dispatchEvent(new Event("input", { bubbles: true }));
              }}>
              + {t(k)}…
            </button>
          ))}
        </div>
        <p className="hint">{t("ed.aboutHint")}</p>
        <ContactWarning show={aboutBad && !err("about")} id="about-live" text={t("err.contact")} />
        <E k="about" />
      </Section>
      </div>

      <div className={dirty
        ? "sticky bottom-[4.6rem] lg:bottom-0 z-10 -mx-5 md:-mx-7 px-5 md:px-7 py-4 bg-surface/95 backdrop-blur border-t border-line rounded-b-[20px] flex flex-wrap items-center gap-x-4 gap-y-2"
        : "flex flex-wrap items-center gap-x-4 gap-y-2"}>
        <SubmitButton className={`btn w-full sm:w-auto ${dirty ? "btn-primary" : "btn-secondary"}`} pending={t("common.saving")}>{t("ed.save")}</SubmitButton>
        {dirty && <span className="text-sm text-muted" role="status">{t("ed.unsaved")}</span>}
      </div>
    </form>
  );
}

/** One part of the form. Closed, it still submits its fields; the summary shows what is filled in. */
function Section({ id, title, summary, empty, open = false, cols = false, children }: {
  id?: string; title: string; summary: string; empty: string; open?: boolean; cols?: boolean; children: ReactNode;
}) {
  return (
    <details open={open} className="group rounded-[14px] border border-line bg-surface">
      <summary className="flex items-center gap-3 px-4 py-3.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="grid min-w-0 flex-1">
          <span className="font-semibold">{title}</span>
          <span className={`text-sm truncate ${summary ? "text-muted" : "text-warn"}`}>{summary || empty}</span>
        </span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <fieldset id={id} className={`scroll-mt-32 grid gap-4 px-4 pb-5 pt-1 ${cols ? "sm:grid-cols-2" : ""}`}>
        <legend className="sr-only">{title}</legend>
        {children}
      </fieldset>
    </details>
  );
}
