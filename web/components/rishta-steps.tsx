"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Check, Phone, UsersRound, FileText, Coffee, HeartHandshake } from "lucide-react";
import { Setu, setuSpans } from "./setu";

const ICONS = [Phone, UsersRound, FileText, Coffee, HeartHandshake];
const EVT = "ps-rishta";
const keyOf = (id: string) => `ps-rishta-${id}`;
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
};
const get = (id: string) => { try { return localStorage.getItem(keyOf(id)) ?? ""; } catch { return ""; } };

/** The ticks for one match, kept on this phone only (nothing is sent or shared). */
function useTicks(id: string, n: number): boolean[] {
  const raw = useSyncExternalStore(subscribe, () => get(id), () => "");
  let v: unknown = [];
  try { v = JSON.parse(raw || "[]"); } catch { /* not ours: start empty */ }
  return Array.from({ length: n }, (_, i) => Array.isArray(v) && !!v[i]);
}

/**
 * After a match: the usual steps two families take, as taps. Each one adds a span to the bridge between the two of you,
 * from your side and theirs in turn; with the last one you meet in the middle.
 */
export function RishtaSteps({ id, title, steps, doneLabel, next, all, a, b, finish }: {
  id: string; title: string; steps: string[]; doneLabel: string;
  /** "Next: {step}", and the line once every step is done. */
  next: string; all: string;
  /** The two of you, as small round pictures. */
  a: ReactNode; b: ReactNode;
  /** Shown once every step is done: congratulations, and closing one's own profile. */
  finish?: ReactNode;
}) {
  const done = useTicks(id, steps.length);
  const toggle = (i: number) => {
    try { localStorage.setItem(keyOf(id), JSON.stringify(done.map((d, n) => (n === i ? !d : d)))); } catch { /* private mode: the tick is not kept */ }
    window.dispatchEvent(new Event(EVT));
  };
  const count = done.filter(Boolean).length;
  const todo = done.findIndex((d) => !d);
  return (
    <section className="card p-5 sm:p-6 grid gap-4" aria-labelledby="rishta-h">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h2 id="rishta-h" className="text-xl font-semibold">{title}</h2>
        <p className="font-semibold text-rose-ink" aria-live="polite">{todo < 0 ? all : next.replace("{step}", () => steps[todo]!)}</p>
      </div>
      <Setu {...setuSpans(count)} a={a} b={b} className="mx-auto w-full max-w-xl" />
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {steps.map((s, i) => {
          const Icon = ICONS[i] ?? Check;
          const on = done[i];
          return (
            <li key={s}>
              <button type="button" aria-pressed={on} onClick={() => toggle(i)}
                className="group grid w-full justify-items-center gap-1.5 text-center rounded-2xl py-2 transition active:scale-95">
                <span className={`relative grid place-items-center w-full max-w-12 sm:max-w-14 aspect-square rounded-full border-2 transition ${on ? "bg-action border-action text-white" : i === todo ? "bg-surface border-rose text-rose ring-4 ring-rose-soft" : "bg-surface border-gold text-rose group-hover:border-rose"}`}>
                  {on ? <Check size={22} strokeWidth={2.6} aria-hidden="true" /> : <Icon size={20} strokeWidth={1.8} aria-hidden="true" />}
                </span>
                <span className={`text-xs sm:text-sm font-semibold leading-tight ${on ? "text-rose-ink" : ""}`}>{s}</span>
                {on && <span className="sr-only">{doneLabel}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {todo < 0 && finish}
    </section>
  );
}

/** One line for a list of matches: how far along the two of you are, and what usually comes next. */
export function RishtaNext({ id, steps, next, all }: { id: string; steps: string[]; next: string; all: string }) {
  const done = useTicks(id, steps.length);
  const count = done.filter(Boolean).length;
  const todo = done.findIndex((d) => !d);
  return (
    <span className="mt-1 flex items-center gap-2 text-sm font-semibold text-rose-ink">
      <span className="flex gap-1" aria-hidden="true">
        {steps.map((s, i) => <span key={s} className={`h-1.5 w-3.5 rounded-full ${i < count ? "bg-saffron" : "bg-line-strong"}`} />)}
      </span>
      {todo < 0 ? all : next.replace("{step}", () => steps[todo]!)}
    </span>
  );
}
