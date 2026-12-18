"use client";

import { useSyncExternalStore } from "react";
import { AArrowUp } from "lucide-react";

// Larger text for anyone who wants it (often parents reading along). One cookie ("ts=lg"), read by the
// layout on the next page so there is no jump; applied at once here by setting data-text on <html>.
const EVT = "ps-text";
const subscribe = (cb: () => void) => { window.addEventListener(EVT, cb); return () => window.removeEventListener(EVT, cb); };
const isBig = () => document.documentElement.dataset.text === "lg";

export function applyTextSize(big: boolean) {
  const root = document.documentElement;
  if (big) root.dataset.text = "lg";
  else delete root.dataset.text;
  document.cookie = `ts=${big ? "lg" : "md"}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  window.dispatchEvent(new Event(EVT));
}

function useBig(initial: boolean) {
  return useSyncExternalStore(subscribe, isBig, () => initial);
}

/** Header button (icon on computers, a full row in the phone menu). Pressed while text is large. */
export function TextSizeToggle({ initial, label, wide }: { initial: boolean; label: string; wide?: boolean }) {
  const big = useBig(initial);
  if (wide) {
    return (
      <button type="button" aria-pressed={big} onClick={() => applyTextSize(!big)}
        className="btn btn-secondary w-full justify-start aria-pressed:border-rose aria-pressed:bg-rose-soft aria-pressed:text-rose-ink">
        <AArrowUp size={18} aria-hidden="true" />{label}
      </button>
    );
  }
  return (
    <button type="button" aria-pressed={big} onClick={() => applyTextSize(!big)} title={label}
      className="btn btn-quiet px-2.5 text-ink hover:text-rose aria-pressed:bg-rose-soft aria-pressed:text-rose-ink">
      <AArrowUp size={20} aria-hidden="true" /><span className="sr-only">{label}</span>
    </button>
  );
}

/** Normal / Large chips (account page). */
export function TextSizePicker({ initial, legend, normal, large }: { initial: boolean; legend: string; normal: string; large: string }) {
  const big = useBig(initial);
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">{legend}</legend>
      <label className="chip">
        <input type="radio" name="textsize" checked={!big} onChange={() => applyTextSize(false)} />
        <span className="text-sm font-semibold" aria-hidden="true">A</span>{normal}
      </label>
      <label className="chip">
        <input type="radio" name="textsize" checked={big} onChange={() => applyTextSize(true)} />
        <span className="text-lg font-semibold leading-none" aria-hidden="true">A</span>{large}
      </label>
    </fieldset>
  );
}
