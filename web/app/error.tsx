"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CloudOff } from "lucide-react";
import { ArchFrame } from "@/components/arch-frame";
import { tr } from "@/lib/i18n-client";
import { ERROR_STRINGS } from "@/lib/i18n-error";

const noop = () => () => {};

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // The page language is on <html lang> (set from the lang cookie by the layout).
  const lang = useSyncExternalStore(noop, () => (document.documentElement.lang.startsWith("hi") ? "hi" : "en"), () => "en") as "en" | "hi";
  const t = tr<keyof (typeof ERROR_STRINGS)["en"]>(ERROR_STRINGS[lang]);
  return (
    <div className="bg-glow">
      <div className="container-narrow max-w-md py-20 md:py-28 grid gap-5 text-center justify-items-center">
        <ArchFrame><CloudOff size={38} strokeWidth={1.6} /></ArchFrame>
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
