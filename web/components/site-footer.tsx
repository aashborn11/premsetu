import Link from "next/link";
import { Logo } from "./logo";
import { getLang } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";
import { BUSINESS } from "@/lib/business";
import { currentViewer } from "@/lib/session";

/** The foot of every page: one dark band, so a page has an end. Links run in rows on a phone, columns on a computer. */
export async function SiteFooter() {
  const lang = await getLang();
  const t = translator(lang);
  // Signed in, the bar at the top or bottom does the navigating: no brand pitch, just rows of links.
  const signedIn = !!(await currentViewer());
  const row = "flex flex-wrap gap-x-5 gap-y-0.5 content-start [&_a]:inline-flex [&_a]:min-h-9 [&_a]:items-center [&_a]:no-underline [&_a:hover]:underline text-[0.95rem]";
  const nav = signedIn ? row : `${row} md:grid md:grid-flow-col md:grid-rows-4 md:gap-x-8 md:justify-start md:text-base`;
  // On a phone the tab bar and My page already lead to these; only help, safety and the legal pages stay.
  const more = signedIn ? "max-md:!hidden" : undefined;
  const head = `font-sans text-sm font-bold text-white/65 pb-1.5${signedIn ? " sr-only" : ""}`;
  return (
    <footer className="site-footer mt-auto bg-plum text-white/75 [&_a]:text-white [&_a:hover]:text-[#f6c878]">
      <div className={`container-page grid ${signedIn ? "gap-2 py-6" : "gap-7 py-10 md:grid-cols-[1.4fr_1.2fr_0.7fr] md:gap-10 md:py-14"}`}>
        {!signedIn && (
          <div className="grid gap-3 content-start justify-items-start">
            <Logo size={48} onDark />
            <p className="max-w-sm">{t("footer.about")}</p>
            <p className="font-display text-2xl text-[#f6c878]" lang="hi">रिश्तों का प्रेम सेतु</p>
          </div>
        )}
        <nav aria-label="PremSetu">
          <h2 className={head}>{t("footer.site")}</h2>
          <div className={nav}>
          <Link href="/browse" className={more}>{t("nav.browse")}</Link>
          <Link href="/how-it-works" className={more}>{t("nav.how")}</Link>
          <Link href="/guna-milan" className={more}>{t("gc.title")}</Link>
          <Link href="/verified" className={more}>{t("nav.why")}</Link>
          <Link href="/membership" className={more}>{t("nav.membership")}</Link>
          <Link href="/about" className={more}>{t("footer.aboutUs")}</Link>
          <Link href="/safety">{t("footer.safety")}</Link>
          <Link href="/contact">{t("footer.contact")}</Link>
          </div>
        </nav>
        <nav aria-label={t("footer.legal")}>
          <h2 className={head}>{t("footer.legal")}</h2>
          <div className={nav}>
          <Link href="/terms">{t("footer.terms")}</Link>
          <Link href="/privacy">{t("footer.privacy")}</Link>
          <Link href="/refund">{t("footer.refund")}</Link>
          <Link href="/delivery">{t("footer.delivery")}</Link>
          </div>
          {t("footer.legalNote") && <p className="text-sm pt-2">{t("footer.legalNote")}</p>}
        </nav>
      </div>
      <p className="container-page pb-6 text-sm text-white/65">
        © {new Date().getFullYear()} {BUSINESS.trade} · {BUSINESS.owner}, sole proprietor, Meerut, Uttar Pradesh
      </p>
    </footer>
  );
}
