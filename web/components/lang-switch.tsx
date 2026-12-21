"use client";

import { usePathname, useSearchParams } from "next/navigation";
import type { Lang } from "@/lib/i18n-dict";
import type { Strings } from "@/lib/i18n-client";
import type { LANG_SWITCH_KEYS } from "@/lib/i18n-keys";

/** हिंदी / English toggle. A plain form post: the page reloads in the other language, same place. */
export function LangSwitch({ lang, s, className = "btn btn-quiet" }: { lang: Lang; s: Strings<(typeof LANG_SWITCH_KEYS)[number]>; className?: string }) {
  const path = usePathname();
  const qs = useSearchParams().toString();
  const other: Lang = lang === "hi" ? "en" : "hi";
  return (
    <form action="/api/lang" method="post">
      <input type="hidden" name="lang" value={other} />
      <input type="hidden" name="back" value={qs ? `${path}?${qs}` : path} />
      <button type="submit" className={className} lang={other} aria-label={s["nav.switchLabel"]}>
        {s["nav.switch"]}
      </button>
    </form>
  );
}
