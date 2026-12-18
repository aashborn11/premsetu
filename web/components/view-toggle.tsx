"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, LayoutGrid, RectangleVertical } from "lucide-react";
import { translator, type Lang } from "@/lib/i18n-dict";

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

export function ViewToggle({ listId, lang }: { listId: string; lang: Lang }) {
  const t = translator(lang);
  const view: View = useSyncExternalStore(subscribe, () => (safeGet() === "one" ? "one" : "grid"), () => "grid");
  useEffect(() => {
    const el = document.getElementById(listId);
    if (el) el.dataset.view = view;
  }, [view, listId]);
  const pick = (v: View) => {
    try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
    window.dispatchEvent(new Event(EVT));
  };
  const step = (dir: 1 | -1) => {
    const el = document.getElementById(listId);
    const li = el?.querySelector("li");
    if (el && li) el.scrollBy({ left: dir * (li.getBoundingClientRect().width + 16), behavior: "smooth" });
  };
  return (
    <div className="flex items-center gap-1.5">
      {view === "one" && (
        <>
          <button type="button" onClick={() => step(-1)} className="btn btn-quiet btn-sm px-2" aria-label={t("vw.prev")}><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" onClick={() => step(1)} className="btn btn-quiet btn-sm px-2" aria-label={t("vw.next")}><ChevronRight size={18} aria-hidden="true" /></button>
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
