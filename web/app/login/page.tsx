import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentViewer } from "@/lib/session";
import { LoginForm } from "./login-form";
import { getLang, getT } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("login.title") };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
  if (await currentViewer()) redirect(safe);
  const lang = await getLang();
  const t = translator(lang);
  return (
    <div className="container-narrow max-w-md py-14 grid gap-6">
      <h1 className="text-3xl font-semibold">{t("login.title")}</h1>
      <div className="card p-5 md:p-7">
        <LoginForm next={safe} lang={lang} />
      </div>
    </div>
  );
}
