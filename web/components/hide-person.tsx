"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, RotateCcw, X } from "lucide-react";
import { SwipeNext } from "./swipe-next";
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

/** The next person to look at: the first of these the viewer has not set aside. */
function usePick(viewer: string | null, ids: string[]): string | null {
  const raw = useHidden(viewer ?? "");
  return (viewer ? ids.find((id) => !raw.includes(`"${id}"`)) : null) ?? ids[0] ?? null;
}

/** "Next profile" on a profile, past anyone set aside. Swiping left or pressing → goes to the same person. */
export function NextPick({ viewer, people, targetId }: { viewer: string | null; people: { id: string; card: React.ReactNode }[]; targetId: string }) {
  const id = usePick(viewer, people.map((x) => x.id));
  const one = people.find((x) => x.id === id);
  return one ? <>{one.card}<SwipeNext href={`/p/${one.id}`} targetId={targetId} /></> : null;
}

/**
 * The "no" on a profile. Until now a profile had a yes and a block and nothing in between. It sets the person aside on
 * this phone (the same list as "Not now" in Browse), moves on to the next profile, and offers Undo. The other person never knows.
 */
export function PassButton({ viewer, id, name, next, round, s }: { viewer: string; id: string; name: string; /** Who could come next, in order. */ next: string[]; /** Only the cross, for the bar on a phone. */ round?: boolean; s: Strings<(typeof HIDE_KEYS)[number]> }) {
  const t = tr(s);
  const router = useRouter();
  const gone = useHidden(viewer).includes(`"${id}"`);
  const to = usePick(viewer, next);
  const back = () => write(viewer, read(viewer).filter((x) => x !== id));
  const pass = () => {
    write(viewer, [...read(viewer).filter((x) => x !== id), id]);
    toast({ text: t("hd.done", { name }), action: { label: t("hd.undo"), run: () => { back(); router.push(`/p/${id}`); } } });
    router.push(to ? `/p/${to}` : "/browse");
  };
  if (gone) {
    return round ? null : (
      <p className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sunken px-4 py-2 text-sm font-semibold">
        {t("hd.aside", { name })}
        <button type="button" onClick={back} className="btn btn-quiet btn-sm"><Eye size={15} aria-hidden="true" />{t("hd.back")}</button>
      </p>
    );
  }
  return round ? (
    <button type="button" onClick={pass} aria-label={t("hd.label", { name })} title={t("hd.notNow")} className="btn btn-secondary btn-lg shrink-0 px-4 shadow-card"><X size={21} aria-hidden="true" /></button>
  ) : (
    <button type="button" onClick={pass} className="btn btn-quiet w-full text-muted"><X size={17} aria-hidden="true" />{t("hd.notNow")}</button>
  );
}
