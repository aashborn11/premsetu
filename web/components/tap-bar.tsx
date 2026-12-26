"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** A thin line along the top while the next page is on its way, so a tap on a slow connection is seen at once.
 *  It waits a moment first: a page that is already here shows no line at all. */
export function TapBar() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const tap = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank" || a.hasAttribute("download") || a.origin !== location.origin) return;
      if (a.pathname + a.search === location.pathname + location.search || a.pathname.startsWith("/api/")) return;
      clearTimeout(wait);
      wait = setTimeout(() => setFrom(here), 180);
    };
    document.addEventListener("click", tap);
    return () => { document.removeEventListener("click", tap); clearTimeout(wait); };
  }, [here]);
  // Gone as soon as the address has changed (`here` is new), and never longer than ten seconds.
  useEffect(() => {
    if (from === null) return;
    const end = setTimeout(() => setFrom(null), 10000);
    return () => clearTimeout(end);
  }, [from]);
  return from === here ? <div className="tap-bar" aria-hidden="true" /> : null;
}
