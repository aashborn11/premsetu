"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Links like /me#matches-h: Next scrolls to the hash right after a client-side navigation, but pages
// that stream behind a loading state (/me) do not have that section yet, so nothing happens. After each
// navigation, wait briefly for the element and scroll to it (scroll-padding keeps it below the header).
// A link to a folded section (<details id=…>, or something inside one) opens the fold too.
function unfold(el: Element) {
  for (let d = el.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
}

export function HashScroll() {
  const pathname = usePathname();
  useEffect(() => {
    const onHash = () => {
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) { unfold(el); el.scrollIntoView({ block: "start" }); }
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    let tries = 0;
    let frame = 0;
    const find = () => {
      const el = document.getElementById(id);
      if (el && !document.querySelector('[aria-busy="true"]')) {
        unfold(el);
        // Only if the browser has not already put it in view (direct loads, same-page jumps).
        const top = el.getBoundingClientRect().top;
        if (top < 0 || top > innerHeight * 0.6) el.scrollIntoView();
        return;
      }
      if (++tries < 120) frame = requestAnimationFrame(find);
    };
    frame = requestAnimationFrame(find);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
}
