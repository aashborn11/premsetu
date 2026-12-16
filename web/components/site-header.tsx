import { Suspense } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "./logo";
import { LangSwitch } from "./lang-switch";
import { currentViewer } from "@/lib/session";
import { pendingReceivedCount } from "@/lib/data";
import { getLang } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";
import { logoutAction } from "@/app/actions";

// Server-rendered header. The phone menu is a plain <details>, so it works without JavaScript.
export async function SiteHeader() {
  const [v, lang] = await Promise.all([currentViewer(), getLang()]);
  const t = translator(lang);
  const waiting = v?.hasProfile ? await pendingReceivedCount(v.id) : 0;
  const links = (
    <>
      <Link href="/browse" className="hover:text-rose">{t("nav.browse")}</Link>
      {!v?.isMember && <Link href="/membership" className="hover:text-rose">{t("nav.membership")}</Link>}
      {v?.isAdmin && <Link href="/admin" className="hover:text-rose">{t("nav.admin")}</Link>}
    </>
  );
  const account = v ? (
    <>
      <Link href="/me" className="btn btn-secondary">
        {t("nav.my")}
        {waiting > 0 && (
          <span className="ml-1 inline-grid min-w-5 h-5 place-items-center rounded-full bg-rose px-1.5 text-xs font-bold text-white">
            {waiting}<span className="sr-only"> {waiting === 1 ? t("nav.waiting1") : t("nav.waitingN")}</span>
          </span>
        )}
      </Link>
      <form action={logoutAction}>
        <button className="btn btn-quiet" type="submit">{t("nav.logout")}</button>
      </form>
    </>
  ) : (
    <>
      <Link href="/login" className="btn btn-quiet">{t("nav.login")}</Link>
      <Link href="/register" className="btn btn-primary">{t("nav.create")}</Link>
    </>
  );
  const switcher = (
    <Suspense fallback={null}>
      <LangSwitch lang={lang} />
    </Suspense>
  );

  return (
    <header className="border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80 sticky top-0 z-20">
      <div className="container-page flex h-16 items-center gap-6">
        <Link href="/" aria-label="PremSetu home" className="no-underline text-ink shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden md:flex items-center gap-6 font-medium text-ink [&_a]:no-underline [&_a]:text-ink">
          {links}
        </nav>
        <div className="ml-auto hidden md:flex items-center gap-2">{switcher}{account}</div>
        <div className="ml-auto flex items-center gap-1 md:hidden">
          {switcher}
          <details className="relative group">
            <summary className="btn btn-secondary list-none [&::-webkit-details-marker]:hidden" aria-label={t("nav.menu")}>
              <Menu size={20} aria-hidden="true" />
            </summary>
            <div className="absolute right-0 mt-2 w-64 card p-3 grid gap-2 shadow-lg [&_a]:no-underline">
              <nav aria-label="Main" className="grid gap-1 font-medium [&>a]:px-2 [&>a]:py-2 [&>a]:text-ink">{links}</nav>
              <div className="grid gap-2 border-t border-line pt-3 [&_.btn]:w-full [&_form]:w-full">{account}</div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
