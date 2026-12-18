"use client";

import { useOptimistic, useRef, useState } from "react";
import { toast } from "./toaster";
import { Heart } from "lucide-react";
import { toggleSavedAction } from "@/app/actions";

/** Shortlist heart on a card. A plain form (works before JavaScript loads); flips at once with JS. */
export function HeartButton({ id, saved, saveLabel, unsaveLabel, toasts }: {
  id: string; saved: boolean; saveLabel: string; unsaveLabel: string;
  /** Confirmation texts: saved, removed, and the "View" link to the shortlist. */
  toasts?: { saved: string; removed: string; view: string };
}) {
  const [on, setOn] = useOptimistic(saved);
  const [pop, setPop] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      action={async (fd) => {
        const next = !on;
        setOn(next);
        if (next) setPop((n) => n + 1);
        // One-at-a-time browsing moves on to the next person after a save (see ViewToggle).
        if (next && form.current) window.dispatchEvent(new CustomEvent("ps-saved", { detail: form.current }));
        await toggleSavedAction(fd);
        if (toasts) toast(next ? { text: toasts.saved, href: "/me/saved", link: toasts.view } : { text: toasts.removed });
      }}
      className="absolute top-2.5 right-2.5 z-10"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="save" value={on ? "0" : "1"} />
      <button
        type="submit"
        aria-label={on ? unsaveLabel : saveLabel}
        aria-pressed={on}
        className={`grid place-items-center size-10 rounded-full backdrop-blur shadow-[0_2px_8px_rgb(0_0_0/0.15)] transition-transform active:scale-90 cursor-pointer ${on ? "bg-action text-white" : "bg-surface/90 text-ink hover:text-rose"}`}
      >
        <Heart key={pop} className={pop ? "heart-pop" : undefined} size={19} fill={on ? "currentColor" : "none"} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </form>
  );
}
