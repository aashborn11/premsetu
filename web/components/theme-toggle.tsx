"use client";

import { useState } from "react";
import { MonitorSmartphone, Moon, Sun } from "lucide-react";
import type { Theme } from "@/lib/theme";

export type { Theme };

/** Remember the choice for a year and apply it at once (the layout reads the cookie on the next page). */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "auto") delete root.dataset.theme;
  else root.dataset.theme = theme;
  document.cookie = `theme=${theme}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

function isDarkNow() {
  const set = document.documentElement.dataset.theme;
  return set ? set === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Moon/sun button in the header: flips between light and dark. Both icons are rendered; CSS shows the right one. */
export function ThemeToggle({ darkLabel, lightLabel, wide }: {
  darkLabel: string; lightLabel: string;
  /** In the phone menu: a full-width row with the label shown (the bar has no room for another icon). */
  wide?: { dark: string; light: string };
}) {
  const flip = () => applyTheme(isDarkNow() ? "light" : "dark");
  if (wide) {
    return (
      <button type="button" onClick={flip} className="btn btn-secondary w-full justify-start">
        <span className="when-light"><span className="inline-flex items-center gap-2"><Moon size={18} aria-hidden="true" />{wide.dark}</span></span>
        <span className="when-dark"><span className="inline-flex items-center gap-2"><Sun size={18} aria-hidden="true" />{wide.light}</span></span>
      </button>
    );
  }
  return (
    <button type="button" onClick={flip} className="btn btn-quiet px-2.5 text-ink hover:text-rose">
      <span className="when-light"><Moon size={19} aria-hidden="true" /><span className="sr-only">{darkLabel}</span></span>
      <span className="when-dark"><Sun size={19} aria-hidden="true" /><span className="sr-only">{lightLabel}</span></span>
    </button>
  );
}

/** Auto / Light / Dark radio chips (account page). Applies at once, no page load. */
export function ThemePicker({ initial, labels, legend }: { initial: Theme; labels: Record<Theme, string>; legend: string }) {
  const [cur, setCur] = useState<Theme>(initial);
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">{legend}</legend>
      {(["auto", "light", "dark"] as const).map((k) => (
        <label key={k} className="chip">
          <input type="radio" name="theme" value={k} checked={cur === k} onChange={() => { setCur(k); applyTheme(k); }} />
          {k === "auto" ? <MonitorSmartphone size={16} aria-hidden="true" /> : k === "light" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          {labels[k]}
        </label>
      ))}
    </fieldset>
  );
}
