"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { NotebookPen, ChevronDown } from "lucide-react";
import { tr, type Strings } from "@/lib/i18n-client";
import type { NOTE_KEYS } from "@/lib/i18n-keys";

// A private note on a profile: a few tap tags and one short line, kept only on this device
// (localStorage, one store per account). Nothing is sent to the server or the other person.
export const NOTE_TAGS = ["family", "ask", "call", "maybe"] as const;
type Tag = (typeof NOTE_TAGS)[number];
type Note = { tags: Tag[]; text: string };
const MAX = 120;
const key = (viewer: string) => `ps_notes_${viewer}`;
const EVT = "ps-notes";

function readAll(viewer: string): Record<string, Note> {
  try {
    const raw = JSON.parse(localStorage.getItem(key(viewer)) ?? "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch { return {}; }
}
function clean(n: unknown): Note {
  const x = (n ?? {}) as Partial<Note>;
  return {
    tags: Array.isArray(x.tags) ? x.tags.filter((t): t is Tag => (NOTE_TAGS as readonly string[]).includes(t)) : [],
    text: typeof x.text === "string" ? x.text.slice(0, MAX) : "",
  };
}
function save(viewer: string, id: string, note: Note) {
  const all = readAll(viewer);
  if (!note.tags.length && !note.text.trim()) delete all[id];
  else all[id] = note;
  try {
    if (Object.keys(all).length) localStorage.setItem(key(viewer), JSON.stringify(all));
    else localStorage.removeItem(key(viewer));
  } catch { /* private mode or full */ }
  window.dispatchEvent(new Event(EVT));
}
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
};
function useNote(viewer: string, id: string): Note | null {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key(viewer)) ?? "", () => "\u0000");
  if (raw === "\u0000") return null; // server render: unknown yet
  return clean(readAll(viewer)[id]);
}

/** On a profile: fold with tag chips and a one-line note. Saves as you tap or type. */
export function PrivateNote({ viewer, id, s }: { viewer: string; id: string; s: Strings<(typeof NOTE_KEYS)[number]> }) {
  const t = tr(s);
  const note = useNote(viewer, id);
  const n = note ?? { tags: [], text: "" };
  const count = n.tags.length + (n.text.trim() ? 1 : 0);
  const toggle = (tag: Tag) => save(viewer, id, { ...n, tags: n.tags.includes(tag) ? n.tags.filter((x) => x !== tag) : [...n.tags, tag] });
  return (
    <details className="group rounded-2xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <NotebookPen size={16} className="text-rose" aria-hidden="true" />
        <span className="flex-1">{t("pn.title")}</span>
        {count > 0 && <span className="badge">{count}</span>}
        <ChevronDown size={16} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="grid gap-3 px-4 pb-4">
        <p className="hint">{t("pn.hint")}</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("pn.title")}>
          {NOTE_TAGS.map((tag) => (
            <button key={tag} type="button" aria-pressed={n.tags.includes(tag)} onClick={() => toggle(tag)} className="chip chip-sm chip-check">
              {t(`pn.${tag}` as (typeof NOTE_KEYS)[number])}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor={`pn-${id}`}>{t("pn.text")}</label>
        <input id={`pn-${id}`} className="input" maxLength={MAX} placeholder={t("pn.text")} value={n.text}
          onChange={(e) => save(viewer, id, { ...n, text: e.target.value })} />
      </div>
    </details>
  );
}

/** Under a saved card: the tags you gave this person, if any. */
export function NoteTags({ viewer, id, s }: { viewer: string; id: string; s: Strings<(typeof NOTE_KEYS)[number]> }) {
  const t = tr(s);
  const note = useNote(viewer, id);
  if (!note || (!note.tags.length && !note.text.trim())) return null;
  return (
    <div className="flex flex-wrap items-center gap-1 px-3 pb-3 -mt-1 text-xs" data-pn={note.tags.join(" ")}>
      <NotebookPen size={13} className="text-rose" aria-label={t("pn.title")} />
      {note.tags.map((tag) => <span key={tag} className="rounded-full bg-rose-soft text-rose-ink px-2 py-0.5 font-semibold">{t(`pn.${tag}` as (typeof NOTE_KEYS)[number])}</span>)}
      {note.text.trim() && <span className="w-full truncate text-muted">{note.text}</span>}
    </div>
  );
}

/** Above the shortlist: tap a tag to see only the people you gave it. Hidden until you tag someone. */
export function NoteFilter({ viewer, ids, listId, s }: { viewer: string; ids: string[]; listId: string; s: Strings<(typeof NOTE_KEYS)[number]> }) {
  const t = tr(s);
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key(viewer)) ?? "", () => "");
  const [pick, setPick] = useState<Tag | null>(null);
  const all = raw ? readAll(viewer) : {};
  const counts = NOTE_TAGS.map((tag) => [tag, ids.filter((id) => clean(all[id]).tags.includes(tag)).length] as const).filter(([, n]) => n > 0);
  const active = pick && counts.some(([tag]) => tag === pick) ? pick : null;
  useEffect(() => {
    const el = document.getElementById(listId);
    if (!el) return;
    if (active) el.dataset.pnf = active; else delete el.dataset.pnf;
  }, [active, listId]);
  if (!counts.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("pn.filter")}>
      <span className="text-sm font-semibold text-muted mr-1">{t("pn.filter")}</span>
      <button type="button" aria-pressed={!active} onClick={() => setPick(null)} className="chip chip-sm chip-check">{t("pn.all")}</button>
      {counts.map(([tag, n]) => (
        <button key={tag} type="button" aria-pressed={active === tag} onClick={() => setPick(active === tag ? null : tag)} className="chip chip-sm chip-check">
          {t(`pn.${tag}` as (typeof NOTE_KEYS)[number])} <span className="tabular-nums text-muted">{n}</span>
        </button>
      ))}
    </div>
  );
}
