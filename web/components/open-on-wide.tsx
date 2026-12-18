"use client";

import { useEffect, useRef } from "react";

/**
 * Folds that sit side by side on wide screens: there they all open at once, so the columns line up and
 * nothing hides behind a tap. Phones keep the folds as the page renders them (the first one open).
 */
export function OpenOnWide({ className, children, min = 768 }: { className?: string; children: React.ReactNode; min?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia(`(min-width: ${min}px)`).matches) return;
    for (const d of ref.current?.querySelectorAll("details") ?? []) d.open = true;
  }, [min]);
  return <div ref={ref} className={className}>{children}</div>;
}
