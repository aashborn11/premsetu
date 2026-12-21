"use client";

import { useEffect } from "react";

/** Registers the offline helper (public/sw.js) on real deployments only. */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || location.hostname === "localhost") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => { /* no offline page: fine */ });
  }, []);
  return null;
}
