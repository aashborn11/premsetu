"use client";

import { useEffect, useState } from "react";
import { Check, Phone, UsersRound, FileText, Coffee, HeartHandshake } from "lucide-react";

const ICONS = [Phone, UsersRound, FileText, Coffee, HeartHandshake];

/**
 * After a match: the usual steps two families take, as taps. Kept on this phone only (nothing is sent or
 * shared), so the person can see at a glance how far things have gone with each match.
 */
export function RishtaSteps({ id, title, steps, doneLabel }: { id: string; title: string; steps: string[]; doneLabel: string }) {
  const key = `ps-rishta-${id}`;
  const [done, setDone] = useState<boolean[]>(() => steps.map(() => false));
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved ticks once, after the first paint
      if (Array.isArray(v)) setDone(steps.map((_, i) => !!v[i]));
    } catch {}
  }, [key, steps]);
  const toggle = (i: number) => {
    const next = done.map((d, n) => (n === i ? !d : d));
    setDone(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  };
  const count = done.filter(Boolean).length;
  return (
    <section className="card p-5 sm:p-6 grid gap-4" aria-labelledby="rishta-h">
      <div className="flex items-center justify-between gap-3">
        <h2 id="rishta-h" className="text-xl font-semibold">{title}</h2>
        <span className="text-sm font-bold text-saffron-ink tabular-nums" aria-live="polite">{count}/{steps.length}</span>
      </div>
      <div className="h-1.5 rounded-full bg-sunken overflow-hidden" aria-hidden="true">
        <div className="h-full rounded-full bg-gradient-to-r from-saffron to-rose transition-[width] duration-500" style={{ width: `${(count / steps.length) * 100}%` }} />
      </div>
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {steps.map((s, i) => {
          const Icon = ICONS[i] ?? Check;
          const on = done[i];
          return (
            <li key={s}>
              <button type="button" aria-pressed={on} onClick={() => toggle(i)}
                className="group grid w-full justify-items-center gap-1.5 text-center rounded-2xl py-2 transition active:scale-95">
                <span className={`relative grid place-items-center size-12 sm:size-14 rounded-full border-2 transition ${on ? "bg-action border-action text-white" : "bg-surface border-gold text-rose group-hover:border-rose"}`}>
                  {on ? <Check size={22} strokeWidth={2.6} aria-hidden="true" /> : <Icon size={20} strokeWidth={1.8} aria-hidden="true" />}
                </span>
                <span className={`text-xs sm:text-sm font-semibold leading-tight ${on ? "text-rose-ink" : ""}`}>{s}</span>
                {on && <span className="sr-only">{doneLabel}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
