"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, LayoutGrid, RectangleVertical } from "lucide-react";
import { tr, type Strings } from "@/lib/i18n-client";
import type { VIEW_TOGGLE_KEYS } from "@/lib/i18n-keys";

// Grid of cards, or one big card at a time (swipe on phones, arrows on computers).
// Only changes how the same list is laid out (data-view on the list); remembered on this device.
type View = "grid" | "one";
const KEY = "ps_view";
const EVT = "ps-view";
const safeGet = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
};

/** The cards actually on screen (people set aside with "Not now" are display:none). */
const shown = (el: HTMLElement) => Array.from(el.children).filter((c) => (c as HTMLElement).offsetWidth > 0);

function move(el: HTMLElement, dir: 1 | -1) {
  const li = shown(el)[0];
  if (li) el.scrollBy({ left: dir * (li.getBoundingClientRect().width + 16), behavior: "smooth" });
}

export function ViewToggle({ listId, s }: { listId: string; s: Strings<(typeof VIEW_TOGGLE_KEYS)[number]> }) {
  const t = tr(s);
  const view: View = useSyncExternalStore(subscribe, () => (safeGet() === "one" ? "one" : "grid"), () => "grid");
  const [pos, setPos] = useState({ i: 0, n: 0 });
  useEffect(() => {
    const el = document.getElementById(listId);
    if (!el) return;
    el.dataset.view = view;
    if (view !== "one") return;
    // Which card is in the middle: drives the "2 / 5" counter and the arrow states.
    const update = () => {
      const items = shown(el);
      const w = (items[0]?.getBoundingClientRect().width ?? 0) + 16;
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      const i = end ? items.length - 1 : w > 0 ? Math.round(el.scrollLeft / w) : 0;
      setPos({ i: Math.max(0, Math.min(i, items.length - 1)), n: items.length });
    };
    // Arrow keys move one card when the row has focus.
    const onKey = (e: KeyboardEvent) => {
      if (e.target !== el || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      e.preventDefault();
      move(el, e.key === "ArrowRight" ? 1 : -1);
    };
    const raf = requestAnimationFrame(update);
    // Someone set aside or brought back ("Not now"): the count changes without a scroll.
    const later = () => { setTimeout(update, 60); };
    window.addEventListener("ps-hide", later);
    // Saved someone with the heart: slide on to the next person, like a "yes" on a swipe app.
    let advance: ReturnType<typeof setTimeout> | undefined;
    const onSaved = (e: Event) => {
      const src = (e as CustomEvent<HTMLElement>).detail;
      if (!src || !el.contains(src)) return;
      clearTimeout(advance);
      advance = setTimeout(() => move(el, 1), 550);
    };
    window.addEventListener("ps-saved", onSaved);
    el.tabIndex = 0;
    el.addEventListener("scroll", update, { passive: true });
    el.addEventListener("keydown", onKey);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      el.removeAttribute("tabindex");
      el.removeEventListener("scroll", update);
      el.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", update);
      window.removeEventListener("ps-hide", later);
      window.removeEventListener("ps-saved", onSaved);
      clearTimeout(advance);
    };
  }, [view, listId]);
  const pick = (v: View) => {
    try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
    window.dispatchEvent(new Event(EVT));
  };
  const step = (dir: 1 | -1) => {
    const el = document.getElementById(listId);
    if (el) move(el, dir);
  };
  return (
    <div className="flex items-center gap-1.5">
      {view === "one" && (
        <>
          <button type="button" onClick={() => step(-1)} disabled={pos.n > 0 && pos.i === 0} className="btn btn-quiet btn-sm px-2 disabled:opacity-35" aria-label={t("vw.prev")}><ChevronLeft size={18} aria-hidden="true" /></button>
          {pos.n > 0 && <span className="min-w-10 text-center text-sm font-semibold text-muted tabular-nums" aria-live="polite">{pos.i + 1} / {pos.n}</span>}
          <button type="button" onClick={() => step(1)} disabled={pos.n > 0 && pos.i === pos.n - 1} className="btn btn-quiet btn-sm px-2 disabled:opacity-35" aria-label={t("vw.next")}><ChevronRight size={18} aria-hidden="true" /></button>
        </>
      )}
      <div className="inline-flex rounded-full border border-line-strong bg-surface p-0.5" role="group" aria-label={t("vw.label")}>
        <button type="button" aria-pressed={view === "grid"} onClick={() => pick("grid")}
          className="grid size-8 place-items-center rounded-full text-muted aria-pressed:bg-rose-soft aria-pressed:text-rose-ink" aria-label={t("vw.grid")}>
          <LayoutGrid size={16} aria-hidden="true" />
        </button>
        <button type="button" aria-pressed={view === "one"} onClick={() => pick("one")}
          className="grid size-8 place-items-center rounded-full text-muted aria-pressed:bg-rose-soft aria-pressed:text-rose-ink" aria-label={t("vw.one")}>
          <RectangleVertical size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
