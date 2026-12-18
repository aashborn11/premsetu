"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { headerOutOfSync } from "@/lib/auth-sync";


/**
 * The layout (with the header) is kept across client-side navigations, so after a sign-in ends on the
 * server the header can still show "My PremSetu" over a login form. Pages that know the real answer
 * render this; on a mismatch it reloads the page data once, so the header and the page agree.
 */
export function AuthSync({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    const attr = document.querySelector("header[data-signed-in]")?.getAttribute("data-signed-in");
    if (headerOutOfSync(attr, signedIn)) {
      done.current = true;
      router.refresh();
    }
  }, [signedIn, router]);
  return null;
}
