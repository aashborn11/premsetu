"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

// The filters fold into one bar (what is set, how many), the way Airbnb and dating apps keep results on
// the first screen. A computer has the room, so there the form is simply open. The quick chips under it cover the common cases; the bar opens the full form.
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
        className="flex w-full items-center gap-3 text-left min-h-11 lg:hidden"
        aria-expanded={open}
        aria-controls="filters-panel"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="size-9 shrink-0 grid place-items-center rounded-full bg-rose-soft text-rose-ink">
          <SlidersHorizontal size={17} aria-hidden="true" />
        </span>
        <span className="grid min-w-0 flex-1 leading-tight">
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
      <div id="filters-panel" className={`${open ? "grid" : "hidden"} gap-4 pt-2 lg:grid lg:pt-0`}>{children}</div>
    </>
  );
}
