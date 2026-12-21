"use client";

import { useEffect, useState } from "react";
import { Smartphone, X } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * "Add PremSetu to your home screen": a one-tap app icon for people who find typing an address hard.
 * Shows only where the phone offers it (Android Chrome and similar) and only until it is added or closed.
 */
export function InstallApp({ title, body, add, close }: { title: string; body: string; add: string; close: string }) {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (localStorage.getItem("ps-install") === "no") return;
    const on = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    const done = () => setEvt(null);
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", on); window.removeEventListener("appinstalled", done); };
  }, []);
  if (!evt || hidden) return null;
  return (
    <section className="card p-4 flex items-center gap-3" aria-label={title}>
      <span className="grid place-items-center size-11 shrink-0 rounded-full bg-marigold-soft text-saffron-ink"><Smartphone size={20} aria-hidden="true" /></span>
      <div className="grid flex-1 min-w-0">
        <p className="font-semibold leading-snug">{title}</p>
        <p className="text-sm text-muted">{body}</p>
      </div>
      <button type="button" className="btn btn-primary btn-sm shrink-0"
        onClick={async () => { await evt.prompt(); await evt.userChoice.catch(() => null); setEvt(null); }}>
        {add}
      </button>
      <button type="button" className="btn btn-quiet btn-sm shrink-0 px-2" aria-label={close}
        onClick={() => { localStorage.setItem("ps-install", "no"); setHidden(true); }}>
        <X size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
