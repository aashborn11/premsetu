import Link from "next/link";
import { Info } from "lucide-react";
import { isDemo } from "@/lib/env";
import { getT } from "@/lib/i18n";

/** A thin notice on every page of the public demo site. Renders nothing elsewhere. */
export async function DemoBanner() {
  if (!isDemo()) return null;
  const t = await getT();
  return (
    <div className="demo-banner" role="note">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-sm">
        <Info size={15} aria-hidden="true" className="shrink-0" />
        <span>{t("demo.banner")}</span>
        <Link href="/login#demo" className="font-semibold underline underline-offset-2">{t("demo.tryLink")}</Link>
      </div>
    </div>
  );
}
