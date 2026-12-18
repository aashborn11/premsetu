import Link from "next/link";
import { Compass } from "lucide-react";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="bg-glow">
      <div className="container-narrow max-w-md py-20 md:py-28 grid gap-5 text-center justify-items-center">
        <span className="grid place-items-center size-24 rounded-full bg-brand text-white shadow-glow motion-safe:animate-float" aria-hidden="true">
          <Compass size={44} strokeWidth={1.75} />
        </span>
        <p className="eyebrow">404</p>
        <h1 className="text-4xl font-semibold">{t("nf.title")}</h1>
        <p className="text-muted text-lg">{t("nf.body")}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">{t("nf.home")}</Link>
          <Link href="/browse" className="btn btn-secondary">{t("common.browse")}</Link>
        </div>
      </div>
    </div>
  );
}
