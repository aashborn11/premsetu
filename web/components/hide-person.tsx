"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Eye, EyeOff, RotateCcw, X } from "lucide-react";
import { tr, type Strings } from "@/lib/i18n-client";
import type { HIDE_KEYS } from "@/lib/i18n-keys";
import { toast } from "./toaster";

// "Not now": take someone out of your Browse list on this device, with Undo. Nothing is sent and the
// other person never knows. Kept in localStorage per viewer; CSS hides the card (li[data-gone]).
const EVT = "ps-hide";
const key = (viewer: string) => `ps_hide_${viewer}`;
const read = (viewer: string): string[] => {
  try { const v = JSON.parse(localStorage.getItem(key(viewer)) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
};
const write = (viewer: string, ids: string[]) => {
  try { localStorage.setItem(key(viewer), JSON.stringify(ids.slice(-200))); } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVT));
};
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
};
/** The stored list as a string (stable snapshot for useSyncExternalStore). */
const useHidden = (viewer: string) =>
  useSyncExternalStore(subscribe, () => { try { return localStorage.getItem(key(viewer)) ?? "[]"; } catch { return "[]"; } }, () => "[]");

export function HideButton({ viewer, id, name, s }: { viewer: string; id: string; name: string; s: Strings<(typeof HIDE_KEYS)[number]> }) {
  const t = tr(s);
  const raw = useHidden(viewer);
  const gone = raw.includes(`"${id}"`);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const li = ref.current?.closest("li");
    if (!li) return;
    if (gone) li.dataset.gone = "";
    else delete li.dataset.gone;
  }, [gone]);
  const hide = () => {
    write(viewer, [...read(viewer).filter((x) => x !== id), id]);
    toast({ text: t("hd.done", { name }), action: { label: t("hd.undo"), run: () => write(viewer, read(viewer).filter((x) => x !== id)) } });
  };
  const back = () => write(viewer, read(viewer).filter((x) => x !== id));
  return (
    <div ref={ref} className="absolute bottom-2.5 right-2.5 z-10">
      {gone ? (
        <button type="button" onClick={back} className="badge-glass inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-rose-ink">
          <Eye size={14} aria-hidden="true" />{t("hd.back")}
        </button>
      ) : (
        <button type="button" onClick={hide} aria-label={t("hd.label", { name })} title={t("hd.notNow")} className="hide-btn badge-glass inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full text-sm font-bold text-ink hover:text-rose">
          <X size={18} aria-hidden="true" /><span className="hide-word">{t("hd.notNow")}</span>
        </button>
      )}
    </div>
  );
}

/** "3 set aside · Show" above the list; shows nothing while nobody in this list is hidden. */
export function HiddenBar({ viewer, ids, listId, s }: { viewer: string; ids: string[]; listId: string; s: Strings<(typeof HIDE_KEYS)[number]> }) {
  const t = tr(s);
  const raw = useHidden(viewer);
  const n = ids.filter((id) => raw.includes(`"${id}"`)).length;
  const showing = useSyncExternalStore(subscribe, () => document.getElementById(listId)?.dataset.showgone === "1", () => false);
  const toggle = () => {
    const el = document.getElementById(listId);
    if (!el) return;
    if (el.dataset.showgone === "1") delete el.dataset.showgone;
    else el.dataset.showgone = "1";
    window.dispatchEvent(new Event(EVT));
  };
  if (n === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <EyeOff size={15} aria-hidden="true" />
      <span>{n === 1 ? t("hd.count1") : t("hd.countN", { n: String(n) })}</span>
      <button type="button" aria-pressed={showing} onClick={toggle} className="chip chip-sm">
        {showing ? t("hd.hideAgain") : t("hd.show")}
      </button>
      <button type="button" onClick={() => { write(viewer, read(viewer).filter((x) => !ids.includes(x))); }} className="chip chip-sm">
        <RotateCcw size={13} aria-hidden="true" />{t("hd.reset")}
      </button>
    </div>
  );
}

/** Leaves people you set aside out of another list too (e.g. "Suggested for you"): marks li[data-pid] as gone. */
export function GoneSweep({ viewer, listId }: { viewer: string; listId: string }) {
  const raw = useHidden(viewer);
  useEffect(() => {
    const el = document.getElementById(listId);
    if (!el) return;
    for (const li of Array.from(el.querySelectorAll<HTMLElement>(":scope > li[data-pid]"))) {
      if (raw.includes(`"${li.dataset.pid}"`)) li.dataset.gone = "";
      else delete li.dataset.gone;
    }
  }, [raw, listId]);
  return null;
}
