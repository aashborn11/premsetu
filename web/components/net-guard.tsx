"use client";

import { WifiOff } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

const watch = (f: () => void) => {
  addEventListener("online", f); addEventListener("offline", f);
  return () => { removeEventListener("online", f); removeEventListener("offline", f); };
};

/** No signal: says so along the top, and holds back every form until it is there again. Sent into nothing, a form would
 *  end on an error page and take what the family typed with it. */
export function NetGuard({ text }: { text: string }) {
  const off = useSyncExternalStore(watch, () => !navigator.onLine, () => false);
  useEffect(() => {
    if (!off) return;
    const hold = (e: SubmitEvent) => { e.preventDefault(); e.stopImmediatePropagation(); };
    addEventListener("submit", hold, true);
    return () => removeEventListener("submit", hold, true);
  }, [off]);
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-0 top-0 z-[70] pointer-events-none">
      {off && <p data-offline="" className="flex items-center justify-center gap-2.5 bg-ink px-4 py-3 text-center font-semibold text-page"><WifiOff size={18} aria-hidden="true" className="shrink-0" />{text}</p>}
    </div>
  );
}
