"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export type ToastDetail = { text: string; href?: string; link?: string; external?: boolean; action?: { label: string; run: () => void } };

/** Show a short confirmation at the bottom of the screen (above the phone tab bar). */
export function toast(detail: ToastDetail) {
  window.dispatchEvent(new CustomEvent<ToastDetail>("ps-toast", { detail }));
}

/** One toast at a time, like Instagram's "Saved" bar. Always in the page as a polite live region. */
export function Toaster() {
  const [cur, setCur] = useState<(ToastDetail & { n: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<ToastDetail>).detail;
      setCur({ ...d, n: Date.now() });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCur(null), 3800);
    };
    window.addEventListener("ps-toast", on);
    return () => window.removeEventListener("ps-toast", on);
  }, []);
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6 z-[60] flex justify-center px-4 pointer-events-none">
      {cur && (
        <div key={cur.n} data-toast="" className="toast pointer-events-auto flex items-center gap-3 rounded-full bg-plum text-white border border-white/10 pl-4 pr-2 py-2 shadow-[0_10px_30px_rgb(30_10_20/0.3)] max-w-md">
          <CheckCircle2 size={18} aria-hidden="true" className="text-[#7fd6b6] shrink-0" />
          <span className="text-sm font-semibold">{cur.text}</span>
          {cur.action ? (
            <button type="button" onClick={() => { cur.action!.run(); setCur(null); }} className="ml-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold text-white hover:bg-white/25">{cur.action.label}</button>
          ) : cur.href && cur.link && cur.external ? (
            <a href={cur.href} target="_blank" rel="noopener noreferrer" className="ml-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold text-white no-underline hover:bg-white/25 hover:text-white">{cur.link}</a>
          ) : cur.href && cur.link ? (
            <Link href={cur.href} className="ml-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold text-white no-underline hover:bg-white/25">{cur.link}</Link>
          ) : <span className="w-2" />}
        </div>
      )}
    </div>
  );
}
