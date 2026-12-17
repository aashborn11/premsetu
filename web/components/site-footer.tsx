import Link from "next/link";
import { Logo } from "./logo";
import { getLang } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";
import { BUSINESS } from "@/lib/business";

export async function SiteFooter() {
  const lang = await getLang();
  const t = translator(lang);
  return (
    <footer className="mt-auto bg-plum text-white/85 [&_a]:text-white/85 [&_a:hover]:text-white [&_h2]:text-white">
      <div className="container-page py-12 grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="grid gap-3 content-start">
          <Logo size={28} onDark />
          <p className="max-w-sm">{t("footer.about")}</p>
          <p className="font-display text-xl text-white" lang="hi">रिश्ता नहीं, जीवन का सेतु</p>
        </div>
        <nav aria-label="PremSetu" className="grid gap-2 content-start [&_a]:no-underline [&_a:hover]:underline">
          <h2 className="font-sans text-sm font-bold uppercase tracking-wider">{t("footer.site")}</h2>
          <Link href="/browse">{t("nav.browse")}</Link>
          <Link href="/membership">{t("nav.membership")}</Link>
          <Link href="/about">{t("footer.aboutUs")}</Link>
          <Link href="/safety">{t("footer.safety")}</Link>
          <Link href="/contact">{t("footer.contact")}</Link>
        </nav>
        <nav aria-label={t("footer.legal")} className="grid gap-2 content-start [&_a]:no-underline [&_a:hover]:underline">
          <h2 className="font-sans text-sm font-bold uppercase tracking-wider">{t("footer.legal")}</h2>
          <Link href="/terms">{t("footer.terms")}</Link>
          <Link href="/privacy">{t("footer.privacy")}</Link>
          <Link href="/refund">{t("footer.refund")}</Link>
          <Link href="/delivery">{t("footer.delivery")}</Link>
          {t("footer.legalNote") && <p className="text-sm">{t("footer.legalNote")}</p>}
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-4 text-sm text-white/70">
          © {new Date().getFullYear()} {BUSINESS.trade} · {BUSINESS.owner}, sole proprietor, Meerut, Uttar Pradesh
        </p>
      </div>
    </footer>
  );
}
