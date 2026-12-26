import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/env";
import { SiteHeader } from "@/components/site-header";
import { getLang } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";
import { SiteFooter } from "@/components/site-footer";
import { DemoBanner } from "@/components/demo-banner";
import { Mukta, Plus_Jakarta_Sans, Rozha_One, Tiro_Devanagari_Hindi } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import { HashScroll } from "@/components/hash-scroll";
import { Toaster } from "@/components/toaster";
import { SwRegister } from "@/components/sw-register";
import { NetGuard } from "@/components/net-guard";
import { TapBar } from "@/components/tap-bar";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { themeAttr, themeFromCookie } from "@/lib/theme";
import "./globals.css";

// Self-hosted at build time by next/font: no request to Google from the visitor's browser.
// Headings: Rozha One, a poster face drawn in India with English and Hindi as one family (like a printed wedding card).
const display = Rozha_One({ subsets: ["latin"], weight: "400", variable: "--font-rozha", display: "swap" });
// People's own words: Tiro, a book face, also with both scripts. Only profiles use it, so no preload.
const words = Tiro_Devanagari_Hindi({ subsets: ["latin"], weight: "400", variable: "--font-tiro", display: "swap", preload: false });
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
// Hindi: the Latin fonts have no Devanagari, so the browser takes those letters from Mukta.
const deva = Mukta({ subsets: ["devanagari"], weight: ["400", "600", "700"], variable: "--font-mukta", display: "swap",
  // Only Hindi pages need it: the browser fetches it when Devanagari text appears (unicode-range), so no preload.
  preload: false });

// The header shows who is signed in, so every page is rendered per request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "PremSetu · Matrimony for every Indian family", template: "%s · PremSetu" },
  description:
    "Find a life partner from every community across India. Profiles are checked by a person, phone numbers stay private until both sides agree, and families meet in person.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "PremSetu",
    title: "PremSetu · Matrimony for every Indian family",
    description: "Profiles checked by a person. Phone numbers private until both sides agree. Families meet in person.",
  },
  twitter: { card: "summary_large_image" },
};

const LIGHT_BAR = "#7a2233";
const DARK_BAR = "#1a1311";

// Browser bar colour follows the site's theme: light unless the person chose Dark (or Auto on a dark phone).
export async function generateViewport(): Promise<Viewport> {
  const theme = themeFromCookie((await cookies()).get("theme")?.value);
  if (theme === "auto") {
    return { themeColor: [
      { media: "(prefers-color-scheme: light)", color: LIGHT_BAR },
      { media: "(prefers-color-scheme: dark)", color: DARK_BAR },
    ] };
  }
  return { themeColor: theme === "dark" ? DARK_BAR : LIGHT_BAR };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  // Light unless the person chose Dark (or Auto, which follows the system). Set on the server: no flash.
  const jar = await cookies();
  const theme = themeAttr(themeFromCookie(jar.get("theme")?.value));
  // Larger text, if the person chose it (header A+ button or account page).
  const text = jar.get("ts")?.value === "lg" ? "lg" : undefined;
  return (
    <html lang={lang === "hi" ? "hi-IN" : "en-IN"} className={`${display.variable} ${words.variable} ${sans.variable} ${deva.variable}`}
      data-theme={theme} data-text={text} suppressHydrationWarning>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn btn-primary">
          {translator(lang)("skip")}
        </a>
        <DemoBanner />
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
        <BottomNav />
        <HashScroll />
        <Suspense fallback={null}><TapBar /></Suspense>
        <NetGuard text={translator(lang)("net.off")} />
        <Toaster />
        <SwRegister />
      </body>
    </html>
  );
}
