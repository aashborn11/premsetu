"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { translator, type Lang } from "@/lib/i18n-dict";

/** हिंदी / English toggle. A plain form post: the page reloads in the other language, same place. */
export function LangSwitch({ lang, className = "btn btn-quiet" }: { lang: Lang; className?: string }) {
  const t = translator(lang);
  const path = usePathname();
  const qs = useSearchParams().toString();
  const other: Lang = lang === "hi" ? "en" : "hi";
  return (
    <form action="/api/lang" method="post">
      <input type="hidden" name="lang" value={other} />
      <input type="hidden" name="back" value={qs ? `${path}?${qs}` : path} />
      <button type="submit" className={className} lang={other} aria-label={t("nav.switchLabel")}>
        {t("nav.switch")}
      </button>
    </form>
  );
}
