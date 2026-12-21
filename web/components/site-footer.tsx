import Link from "next/link";
import { Logo } from "./logo";
import { Toran } from "./festive";
import { getLang } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";
import { BUSINESS } from "@/lib/business";
import { currentViewer } from "@/lib/session";

export async function SiteFooter() {
  const lang = await getLang();
  const t = translator(lang);
  // Signed in on a phone the tab bar does the navigating, so the footer shrinks to two rows of
  // links (same links, no brand pitch); wider screens and visitors get the full footer.
  const compact = !!(await currentViewer());
  const nav = compact ? "flex flex-wrap gap-x-4 gap-y-1.5 text-sm md:grid md:gap-2 md:text-base content-start" : "grid gap-2 content-start";
  const head = `font-sans text-sm font-bold uppercase tracking-wider${compact ? " hidden md:block" : ""}`;
  return (
    <footer className="mt-auto bg-sunken text-muted border-t border-gold/50 [&_a]:text-ink [&_a:hover]:text-rose [&_h2]:text-rose-ink">
      <Toran id="foot-toran" className="opacity-80" />
      <div className={`container-page ${compact ? "py-6 gap-3 md:py-12 md:gap-8" : "py-12 gap-x-6 gap-y-8 grid-cols-2"} grid md:grid-cols-[1.4fr_1fr_1fr]`}>
        <div className={`${compact ? "hidden md:grid" : "grid col-span-2 md:col-span-1"} gap-3 content-start`}>
          <Logo size={48} />
          <p className="max-w-sm">{t("footer.about")}</p>
          <p className="font-display text-xl text-tagline" lang="hi">रिश्तों का प्रेम सेतु</p>
        </div>
        <nav aria-label="PremSetu" className={`${nav} [&_a]:no-underline [&_a:hover]:underline`}>
          <h2 className={head}>{t("footer.site")}</h2>
          <Link href="/browse">{t("nav.browse")}</Link>
          <Link href="/how-it-works">{t("nav.how")}</Link>
          <Link href="/guna-milan">{t("gc.title")}</Link>
          <Link href="/verified">{t("nav.why")}</Link>
          <Link href="/membership">{t("nav.membership")}</Link>
          <Link href="/about">{t("footer.aboutUs")}</Link>
          <Link href="/safety">{t("footer.safety")}</Link>
          <Link href="/contact">{t("footer.contact")}</Link>
        </nav>
        <nav aria-label={t("footer.legal")} className={`${nav} [&_a]:no-underline [&_a:hover]:underline`}>
          <h2 className={head}>{t("footer.legal")}</h2>
          <Link href="/terms">{t("footer.terms")}</Link>
          <Link href="/privacy">{t("footer.privacy")}</Link>
          <Link href="/refund">{t("footer.refund")}</Link>
          <Link href="/delivery">{t("footer.delivery")}</Link>
          {t("footer.legalNote") && <p className="text-sm basis-full">{t("footer.legalNote")}</p>}
        </nav>
      </div>
      <div className="border-t border-line-strong/60">
        <p className={`container-page ${compact ? "py-3 text-xs md:py-4 md:text-sm" : "py-4 text-sm"} text-muted`}>
          © {new Date().getFullYear()} {BUSINESS.trade} · {BUSINESS.owner}, sole proprietor, Meerut, Uttar Pradesh
        </p>
      </div>
    </footer>
  );
}
