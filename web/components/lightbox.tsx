"use client";

import { PhotoMark } from "./photo-mark";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

type Shot = { src: string; alt: string };

/**
 * Full-screen photo viewer for everything inside it marked `a[data-lightbox]` (the link's href is the
 * big image, its <img alt> the caption). Without JavaScript the links still open the photo.
 * Native <dialog>: Escape closes, focus returns to the photo that opened it. Arrow keys and swipe move.
 */
export function Lightbox({ children, labels, mark = "" }: {
  children: React.ReactNode;
  labels: { close: string; prev: string; next: string; of: string };
  /** Faint repeated text over the big photo (the viewer's PremSetu ID), see lib/watermark. */
  mark?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);

  const go = useCallback((d: number) => setI((n) => (shots.length ? (n + d + shots.length) % shots.length : 0)), [shots.length]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-lightbox]");
      if (!a || !el.contains(a) || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const all = [...el.querySelectorAll<HTMLAnchorElement>("a[data-lightbox]")];
      setShots(all.map((x) => ({ src: x.href, alt: x.querySelector("img")?.alt ?? "" })));
      setI(Math.max(0, all.indexOf(a)));
      opener.current = a;
      dlg.current?.showModal();
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, []);

  const shot = shots[i];
  return (
    <div ref={root} className="contents">
      {children}
      <dialog
        ref={dlg}
        aria-label={shot?.alt}
        className="m-auto max-w-none max-h-none w-screen h-dvh bg-transparent p-0 backdrop:bg-[#140810]/92 backdrop:backdrop-blur-sm"
        onClose={() => opener.current?.focus()}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
        onClick={(e) => { if (e.target === e.currentTarget) dlg.current?.close(); }}
        onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          const x0 = touchX.current; const x1 = e.changedTouches[0]?.clientX;
          if (x0 != null && x1 != null && Math.abs(x1 - x0) > 50) go(x1 < x0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        {shot && (
          <div className="relative size-full grid place-items-center p-4 sm:p-10" onClick={(e) => { if (e.target === e.currentTarget) dlg.current?.close(); }}>
            <span className="relative w-[min(92vw,56rem)] h-[80dvh] motion-safe:animate-rise">
              {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked image */}
              <img key={shot.src} src={shot.src} alt={shot.alt} draggable={false} className="size-full object-contain drop-shadow-2xl select-none [-webkit-touch-callout:none]" />
              <PhotoMark text={mark} />
            </span>
            <button type="button" autoFocus onClick={() => dlg.current?.close()} aria-label={labels.close}
              className="absolute top-4 right-4 grid place-items-center size-11 rounded-full bg-white/15 text-white hover:bg-white/25">
              <X size={22} aria-hidden="true" />
            </button>
            {shots.length > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={labels.prev}
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 grid place-items-center size-11 rounded-full bg-white/15 text-white hover:bg-white/25">
                  <ChevronLeft size={24} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={labels.next}
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 grid place-items-center size-11 rounded-full bg-white/15 text-white hover:bg-white/25">
                  <ChevronRight size={24} aria-hidden="true" />
                </button>
                <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold text-white tabular-nums" aria-live="polite">
                  {labels.of.replace("{n}", String(i + 1)).replace("{total}", String(shots.length))}
                </p>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
