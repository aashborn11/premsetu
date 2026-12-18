"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

export type Step = { title: string; body: string; cta: string; href: string };

/** The five steps as a tap-through: one short card at a time instead of five paragraphs. */
export function HomeSteps({ steps, label }: { steps: Step[]; label: string }) {
  const [i, setI] = useState(0);
  const s = steps[i]!;
  return (
    <div className="grid gap-5">
      <div role="tablist" aria-label={label} className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {steps.map((st, n) => (
          <button
            key={st.title}
            type="button"
            role="tab"
            id={`step-tab-${n}`}
            aria-selected={n === i}
            aria-controls="step-panel"
            onClick={() => setI(n)}
            className={`group grid justify-items-center gap-1.5 rounded-2xl px-1 py-2.5 transition ${n === i ? "bg-rose-soft" : "hover:bg-sunken"}`}
          >
            <span
              className={`grid place-items-center size-10 sm:size-12 rounded-full font-display text-lg sm:text-xl font-semibold transition ${
                n === i ? "bg-action text-white shadow-[var(--shadow-glow)]" : n < i ? "bg-rose-soft text-rose border border-rose/40" : "bg-surface text-muted border border-line-strong"
              }`}
            >
              {n + 1}
            </span>
            <span className={`text-[0.78rem] sm:text-sm font-bold leading-tight text-center ${n === i ? "text-rose-ink" : "text-muted"}`}>{st.title}</span>
          </button>
        ))}
      </div>
      <div id="step-panel" role="tabpanel" aria-labelledby={`step-tab-${i}`} className="card p-5 sm:p-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center animate-rise" key={i}>
        <p className="text-lg sm:text-xl font-medium">{s.body}</p>
        <div className="flex gap-2 flex-wrap">
          {i < steps.length - 1 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setI(i + 1)}>
              {steps[i + 1]!.title}<ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
          <Link href={s.href} className="btn btn-primary btn-sm">{s.cta}</Link>
        </div>
      </div>
    </div>
  );
}
