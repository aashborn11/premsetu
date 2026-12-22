import type { Metadata } from "next";
import { LOGIN_KEYS } from "@/lib/i18n-keys";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentViewer } from "@/lib/session";
import { LoginForm } from "./login-form";
import { getLang, getT } from "@/lib/i18n";
import { pick, translator } from "@/lib/i18n-dict";
import { isDemo } from "@/lib/env";
import { DemoAccounts } from "./demo-accounts";
import { AuthShell } from "@/components/auth-shell";
import { AuthSync } from "@/components/auth-sync";
import { hasStaleSession } from "@/lib/auth";
import { safePath } from "@/lib/safe-path";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("login.title") };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; switch?: string; link?: string }> }) {
  const { next, switch: sw, link } = await searchParams;
  const safe = safePath(next, "/me");
  const v = await currentViewer();
  // Demo only: the banner's "Try a sample account" also works when signed in, so people can switch person in one tap.
  if (v && isDemo() && sw === "1") {
    const t = await getT();
    return (
      <AuthShell t={t}>
        <h1 className="text-4xl font-semibold">{t("demo.switchTitle")}</h1>
        <DemoAccounts t={t} bare />
        <Link href="/me" className="btn btn-quiet justify-self-center">{v.firstName ? t("demo.stay", { name: v.firstName }) : t("demo.stayPlain")}</Link>
      </AuthShell>
    );
  }
  // Signed-in people never see the login form: straight on to where they were going (My PremSetu by default).
  if (v) redirect(safe);
  const lost = isDemo() && (await hasStaleSession());
  const lang = await getLang();
  const t = translator(lang);
  return (
    <AuthShell t={t}>
      <AuthSync signedIn={false} />
      <div className="grid gap-1">
        <h1 className="text-4xl font-semibold">{t("auth.welcome")}</h1>
        <p className="text-muted">{t("auth.loginLead")}</p>
      </div>
      {lost && <p className="notice notice-info" role="status">{t("demo.lost")}</p>}
      {link === "old" && <p className="notice notice-info" role="status">{t("login.oldLink")}</p>}
      {isDemo() && <DemoAccounts t={t} />}
      {isDemo() && (
        <p className="flex items-center gap-3 text-muted text-sm before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{t("demo.or")}</p>
      )}
      <div className="card p-5 md:p-7">
        <LoginForm next={safe} strings={pick(lang, LOGIN_KEYS)} />
      </div>
    </AuthShell>
  );
}
