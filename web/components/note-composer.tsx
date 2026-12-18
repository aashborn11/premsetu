"use client";

import { useRef, useState } from "react";
import { ChevronDown, PenLine } from "lucide-react";
import { ContactWarning, useContactCheck } from "@/components/contact-warning";

/**
 * The note sent with an interest, with tap-to-use openers (from their prompts and what you share).
 * Plain textarea underneath (#note): the form posts it as before; the server still checks it.
 */
export function NoteComposer({ label, hint, placeholder, startersLabel, starters, contactWarning, max = 300, open = false }: {
  label: string; hint: string; placeholder: string; startersLabel: string; starters: string[]; contactWarning: string; max?: number; open?: boolean;
}) {
  const [bad, check] = useContactCheck();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [len, setLen] = useState(0);
  const use = (s: string) => {
    const el = ref.current;
    if (!el) return;
    const next = (el.value.trim() ? `${el.value.trim()} ${s}` : s).slice(0, max);
    el.value = next;
    setLen(next.length);
    el.focus();
    el.setSelectionRange(next.length, next.length);
  };
  // Folded by default: most people just tap Send. Opening it puts the cursor in the box.
  return (
    <details className="group" open={open} onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) ref.current?.focus(); }}>
    <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 py-2 text-sm font-semibold hover:border-rose hover:text-rose-ink [&::-webkit-details-marker]:hidden">
      <PenLine size={15} className="text-rose" aria-hidden="true" />{label}
      <ChevronDown size={15} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="field mt-3">
      <label htmlFor="note" className="sr-only">{label}</label>
      {starters.length > 0 && (
        <div className="grid gap-1.5">
          <p className="text-xs font-bold text-muted">{startersLabel}</p>
          <ul className="flex flex-wrap gap-1.5">
            {starters.map((s) => (
              <li key={s}>
                <button type="button" onClick={() => use(s)}
                  className="text-left rounded-2xl border border-line-strong bg-page px-3 py-1.5 text-sm hover:border-rose hover:bg-blush transition-colors">
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <textarea ref={ref} id="note" name="note" className="input min-h-24" maxLength={max} placeholder={placeholder}
        onChange={(e) => { setLen(e.target.value.length); check(e.target.value); }} aria-describedby="note-hint" />
      <p id="note-hint" className="hint flex justify-between gap-3"><span>{hint}</span><span className="tabular-nums shrink-0" aria-hidden="true">{len}/{max}</span></p>
      <ContactWarning show={bad} id="note-live" text={contactWarning} />
    </div>
    </details>
  );
}
