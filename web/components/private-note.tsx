"use client";

import { useSyncExternalStore } from "react";
import { NotebookPen, ChevronDown } from "lucide-react";
import { translator, type Lang, type Key } from "@/lib/i18n-dict";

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
export function PrivateNote({ viewer, id, lang }: { viewer: string; id: string; lang: Lang }) {
  const t = translator(lang);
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
              {t(`pn.${tag}` as Key)}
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
export function NoteTags({ viewer, id, lang }: { viewer: string; id: string; lang: Lang }) {
  const t = translator(lang);
  const note = useNote(viewer, id);
  if (!note || (!note.tags.length && !note.text.trim())) return null;
  return (
    <div className="flex flex-wrap items-center gap-1 px-3 pb-3 -mt-1 text-xs">
      <NotebookPen size={13} className="text-rose" aria-label={t("pn.title")} />
      {note.tags.map((tag) => <span key={tag} className="rounded-full bg-rose-soft text-rose-ink px-2 py-0.5 font-semibold">{t(`pn.${tag}` as Key)}</span>)}
      {note.text.trim() && <span className="w-full truncate text-muted">{note.text}</span>}
    </div>
  );
}
