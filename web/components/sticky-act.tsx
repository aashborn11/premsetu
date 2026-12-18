"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Phones: a floating call-to-action that steps aside once the real form (#targetId) is on screen, so two buttons never stack. */
export function StickyAct({ targetId, children }: { targetId: string; children: ReactNode }) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Treat the target as reached once its top comes within the lower part of the screen (above the tab bar).
    const io = new IntersectionObserver(([e]) => setAway(!!e && (e.isIntersecting || e.boundingClientRect.top < 0)),
      { rootMargin: "0px 0px -35% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);
  return (
    <div data-sticky-act={away ? "away" : "shown"} inert={away}
         className={`lg:hidden fixed inset-x-0 bottom-[4.6rem] md:bottom-6 z-20 px-4 pointer-events-none flex justify-center transition-[opacity,translate] duration-200 motion-reduce:transition-none ${away ? "opacity-0 translate-y-4" : ""}`}>
      {children}
    </div>
  );
}
