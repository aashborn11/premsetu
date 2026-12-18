"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type MeTab = { id: string; label: string; n: number; hot?: boolean; panel: ReactNode };

/**
 * Matches / waiting / sent on My PremSetu: the three counts are tabs, and only the list you
 * tapped is shown, so the page is one short screen instead of three long boxes.
 * Links like /me#matches-h open that tab.
 */
export function MeTabs({ tabs, initial, label }: { tabs: MeTab[]; initial: string; label: string }) {
  const [active, setActive] = useState(initial);
  const box = useRef<HTMLDivElement>(null);
  const jump = useRef(false);

  const ids = tabs.map((x) => x.id).join(" ");
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (ids.split(" ").includes(id)) { jump.current = true; setActive(id); }
    };
    fromHash();
    addEventListener("hashchange", fromHash);
    return () => removeEventListener("hashchange", fromHash);
  }, [ids]);

  useEffect(() => {
    if (!jump.current) return;
    jump.current = false;
    const el = box.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * 0.5) el.scrollIntoView();
  }, [active]);

  const move = (i: number) => {
    const next = tabs[(i + tabs.length) % tabs.length]!;
    setActive(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  return (
    <div ref={box} className="grid gap-3 scroll-mt-24">
      <div role="tablist" aria-label={label} className="grid grid-cols-3 gap-2 sm:gap-3">
        {tabs.map((x, i) => {
          const on = x.id === active;
          return (
            <button key={x.id} id={`tab-${x.id}`} type="button" role="tab" aria-selected={on} aria-controls={`panel-${x.id}`}
              tabIndex={on ? 0 : -1} onClick={() => setActive(x.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") { e.preventDefault(); move(i + 1); }
                if (e.key === "ArrowLeft") { e.preventDefault(); move(i - 1); }
              }}
              className={`relative grid gap-0.5 rounded-[18px] border p-3 sm:p-4 text-left transition
                ${on ? "border-rose bg-surface shadow-card ring-4 ring-rose-soft" : "border-line bg-sunken/60 hover:border-line-strong"}`}>
              <span className={`font-display text-3xl font-semibold ${on || x.hot ? "text-rose" : "text-ink"}`}>{x.n}</span>
              <span className="text-xs sm:text-sm font-semibold text-muted leading-snug">{x.label}</span>
              {x.hot && !on && <span className="absolute top-3 right-3 size-2.5 rounded-full bg-rose" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {tabs.map((x) => (
        <div key={x.id} id={`panel-${x.id}`} role="tabpanel" aria-labelledby={`tab-${x.id}`} hidden={x.id !== active}>
          {x.panel}
        </div>
      ))}
    </div>
  );
}
