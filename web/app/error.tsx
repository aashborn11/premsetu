"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CloudOff } from "lucide-react";
import { translator, type Lang } from "@/lib/i18n-dict";

const noop = () => () => {};

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // The page language is on <html lang> (set from the lang cookie by the layout).
  const lang = useSyncExternalStore(noop, () => (document.documentElement.lang.startsWith("hi") ? "hi" : "en"), () => "en") as Lang;
  const t = translator(lang);
  return (
    <div className="bg-glow">
      <div className="container-narrow max-w-md py-20 md:py-28 grid gap-5 text-center justify-items-center">
        <span className="grid place-items-center size-24 rounded-full bg-brand text-white shadow-glow" aria-hidden="true">
          <CloudOff size={42} strokeWidth={1.75} />
        </span>
        <h1 className="text-4xl font-semibold">{t("ep.title")}</h1>
        <p className="text-muted text-lg">{t("ep.body")}</p>
        {error.digest && <p className="text-xs text-muted">{t("ep.ref", { id: error.digest })}</p>}
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-primary" onClick={reset}>{t("ep.retry")}</button>
          <Link href="/" className="btn btn-secondary">{t("nf.home")}</Link>
        </div>
      </div>
    </div>
  );
}
