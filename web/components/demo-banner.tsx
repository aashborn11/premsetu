import Link from "next/link";
import { Info } from "lucide-react";
import { isDemo } from "@/lib/env";
import { getT } from "@/lib/i18n";

/** A thin notice on every page of the public demo site. Renders nothing elsewhere. */
export async function DemoBanner() {
  if (!isDemo()) return null;
  const t = await getT();
  return (
    <aside className="demo-banner" aria-label={t("demo.label")}>
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 py-1.5 sm:py-2 text-xs sm:text-sm text-center">
        <Info size={15} aria-hidden="true" className="shrink-0 hidden sm:block" />
        <span className="hidden sm:inline">{t("demo.banner")}</span>
        <span className="sm:hidden">{t("demo.short")}</span>
        <Link href="/login?switch=1#demo" className="font-semibold underline underline-offset-2">{t("demo.tryLink")}</Link>
      </div>
    </aside>
  );
}
