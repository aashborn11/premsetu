import type { Metadata } from "next";
import { RESET_KEYS } from "@/lib/i18n-keys";
import Link from "next/link";
import { Mark } from "@/components/mark";
import { getLang, getT } from "@/lib/i18n";
import { pick, translator } from "@/lib/i18n-dict";
import { resetAllowed } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { ResetForm } from "./reset-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("rp.title"), robots: { index: false }, referrer: "no-referrer" };
}
export const dynamic = "force-dynamic";

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string; expired?: string }> }) {
  const { token, expired } = await searchParams;
  const lang = await getLang();
  const t = translator(lang);
  const ok = !expired && (await resetAllowed(token));
  return (
    <AuthShell t={t}>
      <div className="flex items-center justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-4xl font-semibold">{t("rp.title")}</h1>
          <p className="text-muted">{ok ? t("rp.lead") : t("rp.expired")}</p>
        </div>
        <Mark name="key" eager className="size-20 sm:size-28" />
      </div>
      <div className="card p-5 md:p-7">
        {ok ? <ResetForm strings={pick(lang, RESET_KEYS)} token={token} /> : <Link href="/forgot" className="btn btn-primary btn-lg w-full">{t("rp.again")}</Link>}
      </div>
    </AuthShell>
  );
}
