import Link from "next/link";
import { Logo } from "./logo";
import { getLang } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";
import { BUSINESS } from "@/lib/business";

export async function SiteFooter() {
  const lang = await getLang();
  const t = translator(lang);
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-page py-10 grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="grid gap-3 content-start">
          <Logo size={26} />
          <p className="text-muted max-w-sm">{t("footer.about")}</p>
        </div>
        <nav aria-label="PremSetu" className="grid gap-2 content-start [&_a]:no-underline [&_a:hover]:underline">
          <h2 className="font-semibold">{t("footer.site")}</h2>
          <Link href="/browse">{t("nav.browse")}</Link>
          <Link href="/membership">{t("nav.membership")}</Link>
          <Link href="/about">{t("footer.aboutUs")}</Link>
          <Link href="/safety">{t("footer.safety")}</Link>
          <Link href="/contact">{t("footer.contact")}</Link>
        </nav>
        <nav aria-label={t("footer.legal")} className="grid gap-2 content-start [&_a]:no-underline [&_a:hover]:underline">
          <h2 className="font-semibold">{t("footer.legal")}</h2>
          <Link href="/terms">{t("footer.terms")}</Link>
          <Link href="/privacy">{t("footer.privacy")}</Link>
          <Link href="/refund">{t("footer.refund")}</Link>
          <Link href="/delivery">{t("footer.delivery")}</Link>
          {t("footer.legalNote") && <p className="text-sm text-muted">{t("footer.legalNote")}</p>}
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-4 text-sm text-muted">
          © {new Date().getFullYear()} {BUSINESS.trade} · {BUSINESS.owner}, sole proprietor, Meerut, Uttar Pradesh
        </p>
      </div>
    </footer>
  );
}
