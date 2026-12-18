"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

// Phones: the filters fold into one bar (what is set, how many), the way Airbnb and dating apps
// keep results on the first screen. Wider screens always show the form; the bar is hidden there.
export function FilterToggle({ label, summary, count, countLabel, children }: {
  label: string;
  summary: string;
  count: number;
  countLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="sm:hidden flex w-full items-center gap-3 text-left min-h-11"
        aria-expanded={open}
        aria-controls="filters-panel"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="size-10 shrink-0 grid place-items-center rounded-full bg-rose-soft text-rose-ink">
          <SlidersHorizontal size={18} aria-hidden="true" />
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="font-bold flex items-center gap-2">
            {label}
            {count > 0 && (
              <span className="rounded-full bg-action text-white text-xs px-2 py-0.5" aria-label={countLabel}>{count}</span>
            )}
          </span>
          <span className="text-sm text-muted truncate">{summary}</span>
        </span>
        <ChevronDown size={20} aria-hidden="true" className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div id="filters-panel" className={`${open ? "grid" : "hidden"} sm:grid gap-4`}>{children}</div>
    </>
  );
}
