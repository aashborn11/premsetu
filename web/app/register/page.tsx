import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentViewer } from "@/lib/session";
import { RegisterForm } from "./register-form";
import { AuthShell } from "@/components/auth-shell";
import { AuthSync } from "@/components/auth-sync";
import { getLang, getT } from "@/lib/i18n";
import { translator } from "@/lib/i18n-dict";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("reg.title") };
}

export default async function RegisterPage() {
  // Signed-in people never see the sign-up form.
  if (await currentViewer()) redirect("/me");
  const lang = await getLang();
  const t = translator(lang);
  return (
    <AuthShell t={t}>
      <AuthSync signedIn={false} />
      <div className="grid gap-1">
        <h1 className="text-4xl font-semibold">{t("reg.title")}</h1>
        <p className="text-muted">{t("reg.lead")}</p>
      </div>
      <div className="card p-5 md:p-7">
        <RegisterForm lang={lang} />
      </div>
    </AuthShell>
  );
}
