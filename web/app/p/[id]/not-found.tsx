import Link from "next/link";
import { Mark } from "@/components/mark";
import { getT } from "@/lib/i18n";

/** A link to a profile that is not open any more: families keep these in WhatsApp for months. Not a "404". */
export default async function ProfileGone() {
  const t = await getT();
  return (
    <div className="bg-glow">
      <div className="container-narrow max-w-lg py-14 md:py-20 grid gap-5 text-center justify-items-center">
        <Mark name="search" eager className="size-44" />
        <h1 className="text-3xl sm:text-4xl font-semibold">{t("gone.title")}</h1>
        <p className="text-muted text-lg">{t("gone.body")}</p>
        <Link href="/browse" className="btn btn-primary">{t("gone.cta")}</Link>
      </div>
    </div>
  );
}
