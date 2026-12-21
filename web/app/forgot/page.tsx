import type { Metadata } from "next";
import { FORGOT_KEYS } from "@/lib/i18n-keys";
import Link from "next/link";
import { getLang, getT } from "@/lib/i18n";
import { pick, translator } from "@/lib/i18n-dict";
import { AuthShell } from "@/components/auth-shell";
import { ForgotForm } from "./forgot-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("fp.title"), robots: { index: false } };
}

export default async function ForgotPage() {
  const lang = await getLang();
  const t = translator(lang);
  return (
    <AuthShell t={t}>
      <div className="grid gap-1">
        <Link href="/login" className="text-sm">{t("fp.back")}</Link>
        <h1 className="text-4xl font-semibold">{t("fp.title")}</h1>
        <p className="text-muted">{t("fp.lead")}</p>
      </div>
      <div className="card p-5 md:p-7"><ForgotForm strings={pick(lang, FORGOT_KEYS)} /></div>
    </AuthShell>
  );
}
