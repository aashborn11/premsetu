"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Phones: swipe left anywhere on a profile to open the next one (the "Next profile" card is the
// visible way; this is the shortcut). Ignores swipes that start in something that scrolls sideways
// (photo strip, chips), in a form field, or that are mostly vertical. The article follows the finger a
// little so the gesture feels answered.
export function SwipeNext({ href, targetId }: { href: string; targetId: string }) {
  const router = useRouter();
  // Keyboards: the → key opens the next profile too, unless the reader is typing, a photo viewer is
  // open, or a modifier is held (browser shortcuts).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || t.closest("input, textarea, select, dialog, [role=slider]"))) return;
      if (document.querySelector("dialog[open]")) return;
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [href, router]);
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el || !window.matchMedia("(pointer: coarse)").matches) return;
    let x0 = 0, y0 = 0, on = false, dx = 0;
    const skip = (t: EventTarget | null) =>
      t instanceof Element && !!t.closest("input, textarea, select, button, [data-noswipe], .snap-row, dialog");
    const reset = () => { el.style.transform = ""; el.style.transition = "transform .2s ease"; };
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1 || skip(e.target)) { on = false; return; }
      on = true; dx = 0; x0 = e.touches[0]!.clientX; y0 = e.touches[0]!.clientY; el.style.transition = "";
    };
    const move = (e: TouchEvent) => {
      if (!on) return;
      const x = e.touches[0]!.clientX - x0, y = e.touches[0]!.clientY - y0;
      if (Math.abs(y) > Math.abs(x)) { on = false; reset(); return; }
      dx = Math.min(0, x);
      el.style.transform = `translateX(${dx / 4}px)`;
    };
    const end = () => {
      if (!on) return;
      on = false;
      if (dx < -90) { el.style.transition = "transform .15s ease"; el.style.transform = "translateX(-24px)"; router.push(href); }
      else reset();
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", reset);
    router.prefetch(href);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", reset);
      el.style.transform = "";
    };
  }, [href, targetId, router]);
  return null;
}
