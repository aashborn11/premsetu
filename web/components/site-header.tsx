import { MenuCloser } from "./menu-closer";
import { Suspense } from "react";
import Link from "next/link";
import { Bell, Menu, Phone } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import { Logo } from "./logo";
import { LangSwitch } from "./lang-switch";
import { ThemeToggle } from "./theme-toggle";
import { TextSizeToggle } from "./text-size";
import { cookies } from "next/headers";
import { currentViewer } from "@/lib/session";
import { pendingReceivedCount } from "@/lib/data";
import { getLang } from "@/lib/i18n";
import { pick, translator } from "@/lib/i18n-dict";
import { LANG_SWITCH_KEYS } from "@/lib/i18n-keys";
import { logoutAction } from "@/app/actions";

// Server-rendered header. The compact menu (phones and tablets, below 1024px) is a plain <details>, so it works without JavaScript.
export async function SiteHeader() {
  const [v, lang, jar] = await Promise.all([currentViewer(), getLang(), cookies()]);
  const bigText = jar.get("ts")?.value === "lg";
  const t = translator(lang);
  const langS = pick(lang, LANG_SWITCH_KEYS);
  const waiting = v?.hasProfile ? await pendingReceivedCount(v.id) : 0;
  const links = (
    <>
      <Link href="/browse" className="rounded-full px-3 py-1.5 hover:bg-sunken">{t("nav.browse")}</Link>
      {!v && <Link href="/how-it-works" className="rounded-full px-3 py-1.5 hover:bg-sunken">{t("nav.how")}</Link>}
      {/* Signed in with a profile: the kundali (and Guna Milan) are on My PremSetu. */}
      {!v?.hasProfile && <Link href="/guna-milan" className="rounded-full px-3 py-1.5 hover:bg-sunken">{t("gm.title")}</Link>}
      {/* Same as the phone tab bar's "Saved": desktop has no tab bar. */}
      {v?.hasProfile && <Link href="/me/saved" className="rounded-full px-3 py-1.5 hover:bg-sunken">{t("tab.saved")}</Link>}
      {!v?.isMember && !(v?.isAdmin && !v.hasProfile) && <Link href="/membership" className="rounded-full px-3 py-1.5 hover:bg-sunken">{t("nav.membership")}</Link>}
      {v?.isAdmin && <Link href="/admin" className="rounded-full px-3 py-1.5 hover:bg-sunken">{t("nav.admin")}</Link>}
    </>
  );
  // The team account has no profile: no "My PremSetu" (it would only say so); Admin is in the links.
  const teamOnly = !!v?.isAdmin && !v.hasProfile;
  const account = v ? (
    <>
      {!teamOnly && <Link href="/me" className="btn btn-secondary pl-1.5">
        {/* The initial sits underneath, so nothing looks empty while the photo loads. */}
        <span aria-hidden="true" className="relative grid place-items-center size-8 rounded-full bg-brand text-white text-sm font-bold overflow-hidden">
          {(v.firstName ?? v.email).charAt(0).toUpperCase()}
          {v.photo && (
            // eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser
            <img src={v.photo} alt="" width={32} height={32} className="absolute inset-0 size-8 rounded-full object-cover" />
          )}
        </span>
        {t("nav.my")}
        {waiting > 0 && (
          <span className="ml-1 inline-grid min-w-5 h-5 place-items-center rounded-full bg-rose px-1.5 text-xs font-bold text-white">
            {waiting}<span className="sr-only"> {waiting === 1 ? t("nav.waiting1") : t("nav.waitingN")}</span>
          </span>
        )}
      </Link>}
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
      <LangSwitch lang={lang} s={langS} />
    </Suspense>
  );
  // Activity: everything that happened with your interests. A dot when someone is waiting for your answer.
  const bell = v?.hasProfile ? (
    <Link href="/me/activity" className="btn btn-quiet relative px-2! in-data-[text=lg]:max-[400px]:px-1! text-ink" aria-label={waiting > 0 ? `${t("ev.open")}, ${t("ev.new", { n: waiting })}` : t("ev.open")}>
      <Bell size={20} aria-hidden="true" />
      {waiting > 0 && <span className="absolute top-2 right-2 size-2.5 rounded-full bg-rose ring-2 ring-surface" aria-hidden="true" />}
    </Link>
  ) : null;
  const themer = (
    <>
      <TextSizeToggle initial={bigText} label={t("ts.bigger")} />
      <ThemeToggle darkLabel={t("theme.toDark")} lightLabel={t("theme.toLight")} />
    </>
  );

  return (
    <header data-signed-in={v ? "1" : "0"} style={{ viewTransitionName: "site-header" }} className="border-b border-line/70 bg-surface/85 backdrop-blur-md supports-[backdrop-filter]:bg-surface/70 sticky top-0 z-20">
      <div className="container-page flex h-[4.25rem] items-center gap-2 in-data-[text=lg]:max-[400px]:gap-1 sm:gap-4 max-[400px]:px-3.5!">
        {/* The name is the logo's own words plus "home", so voice control users can say what they see. */}
        <Link href="/" className="no-underline text-ink shrink-0">
          <Logo size={42} />
          <span className="sr-only">{t("a11y.home")}</span>
        </Link>
        <nav aria-label={t("a11y.main")} className="hidden lg:flex items-center gap-1 font-semibold text-ink [&_a]:no-underline [&_a]:text-ink">
          {links}
        </nav>
        <div className="ml-auto hidden lg:flex items-center gap-2">{themer}{switcher}{bell}{account}</div>
        <div className="hdr-tight ml-auto flex items-center gap-0.5 lg:hidden">
          <Suspense fallback={null}>
            <LangSwitch lang={lang} s={langS} className="btn btn-quiet px-2! in-data-[text=lg]:max-[400px]:px-1!" />
          </Suspense>
          {/* Coming back is the most common visit: log-in is not hidden in the menu (very narrow phones still find it there). */}
          {!v && <Link href="/login" className="btn btn-quiet px-2! max-[374px]:hidden in-data-[text=lg]:max-[420px]:hidden">{t("nav.login")}</Link>}
          {bell}
          <MenuCloser />
          <details data-menu className="relative group">
            <summary className="btn btn-secondary px-3 min-w-11 list-none [&::-webkit-details-marker]:hidden" aria-label={t("nav.menu")}>
              <Menu size={20} aria-hidden="true" />
            </summary>
            <div className="absolute right-0 mt-2 w-72 card p-3 grid gap-2 shadow-[var(--shadow-lift)] animate-rise [&_a]:no-underline">
              <nav aria-label={t("a11y.main")} className="grid gap-1 font-medium [&>a]:px-2 [&>a]:py-2 [&>a]:text-ink">{links}</nav>
              <div className="grid gap-2 border-t border-line pt-3 [&_.btn]:w-full [&_form]:w-full">
                <TextSizeToggle initial={bigText} label={t("ts.bigger")} wide />
                <ThemeToggle darkLabel={t("theme.toDark")} lightLabel={t("theme.toLight")} wide={{ dark: t("theme.dark"), light: t("theme.light") }} />
                {account}
              </div>
              <a href={`tel:${BUSINESS.phone.replace(/[^\d+]/g, "")}`} className="flex items-center justify-center gap-1.5 border-t border-line pt-3 text-sm font-semibold text-ink">
                <Phone size={15} className="text-rose" aria-hidden="true" />{t("nav.help")} {BUSINESS.phone}
              </a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
