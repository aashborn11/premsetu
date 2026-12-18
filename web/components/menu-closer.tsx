"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// The phone menu is a plain <details> (works without JavaScript). With JavaScript it also closes the
// way people expect: on a tap outside it, on Escape, and after moving to another page.
export function MenuCloser() {
  const path = usePathname();
  useEffect(() => {
    document.querySelectorAll<HTMLDetailsElement>("details[data-menu][open]").forEach((d) => { d.open = false; });
  }, [path]);
  useEffect(() => {
    const open = () => Array.from(document.querySelectorAll<HTMLDetailsElement>("details[data-menu][open]"));
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      for (const d of open()) {
        const link = (target as Element).closest?.("a[href]");
        if (!d.contains(target) || (link && d.contains(link))) d.open = false;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      for (const d of open()) { d.open = false; d.querySelector("summary")?.focus(); }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); };
  }, []);
  return null;
}
