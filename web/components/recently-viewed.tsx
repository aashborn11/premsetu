"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { History, X } from "lucide-react";
import { initialsOf, toneVars } from "@/components/portrait";
import { tr, type Strings } from "@/lib/i18n-client";
import type { RECENT_KEYS } from "@/lib/i18n-keys";

// Profiles a signed-in person opened lately, kept only on their own device (localStorage),
// one list per account so two people on one phone don't see each other's.
type Seen = { id: string; name: string; age: number; city: string };
const MAX = 8;
const key = (viewer: string) => `ps_recent_${viewer}`;
const EVT = "ps-recent";

function read(viewer: string): Seen[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key(viewer)) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x) => x && typeof x.id === "string" && typeof x.name === "string").slice(0, MAX) : [];
  } catch { return []; }
}
function write(viewer: string, list: Seen[]) {
  try {
    if (list.length) localStorage.setItem(key(viewer), JSON.stringify(list.slice(0, MAX)));
    else localStorage.removeItem(key(viewer));
  } catch { /* private mode or full: nothing to keep */ }
  window.dispatchEvent(new Event(EVT));
}

/** Put on a profile page: remembers this visit (first name, age, city only). Renders nothing. */
export function RecordView({ viewer, seen }: { viewer: string; seen: Seen }) {
  useEffect(() => {
    const first = seen.name.trim().split(/\s+/)[0] || seen.name;
    write(viewer, [{ ...seen, name: first }, ...read(viewer).filter((x) => x.id !== seen.id)]);
  }, [viewer, seen]);
  return null;
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
};

/** A row of the last few profiles opened, with a way to clear it. Hidden when empty. */
export function RecentlyViewed({ viewer, photos, s }: { viewer: string; /** Members only: others may not load anyone's photo, so none is asked for. */ photos: boolean; s: Strings<(typeof RECENT_KEYS)[number]> }) {
  const t = tr(s);
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key(viewer)) ?? "", () => "");
  if (!raw) return null;
  const list = read(viewer);
  if (!list.length) return null;
  return (
    <section className="grid gap-3" aria-labelledby="recent-h">
      <div className="flex items-center justify-between gap-2">
        <h2 id="recent-h" className="font-sans tracking-normal font-bold text-base flex items-center gap-2">
          <History size={17} className="text-rose" aria-hidden="true" />{t("me.recent")}
        </h2>
        <button type="button" onClick={() => write(viewer, [])} className="btn btn-quiet btn-sm text-muted">
          <X size={15} aria-hidden="true" />{t("me.recentClear")}
        </button>
      </div>
      <ul className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar sm:flex-wrap py-0.5">
        {list.map((p) => (
          <li key={p.id} className="shrink-0">
            <Link href={`/p/${p.id}`} className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface text-ink pl-1 pr-3.5 py-1 text-sm no-underline hover:border-rose transition-colors">
              <span className="relative grid size-8 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                <span className="portrait pt-ink grid place-items-center size-8 rounded-full font-display text-sm font-medium" style={toneVars(p.id)}>{initialsOf(p.name)}</span>
                {/* The photo covers the initials when this viewer may see it; otherwise it removes itself. */}
                {photos && (
                  // eslint-disable-next-line @next/next/no-img-element -- private, access-checked image
                  <img src={`/api/photo/${p.id}`} alt="" width={32} height={32} loading="lazy" className="absolute inset-0 size-8 object-cover" onError={(e) => e.currentTarget.remove()} />
                )}
              </span>
              <span><span className="font-semibold">{p.name}, {p.age}</span>{p.city && <span className="text-muted"> · {p.city}</span>}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
