import type { Metadata } from "next";
import { REGISTER_KEYS } from "@/lib/i18n-keys";
import { redirect } from "next/navigation";
import { currentViewer } from "@/lib/session";
import { Phone } from "lucide-react";
import { RegisterForm } from "./register-form";
import { BUSINESS } from "@/lib/business";
import { rupees } from "@/lib/fields";
import { pricePaise } from "@/lib/plans";
import { AuthShell } from "@/components/auth-shell";
import { AuthSync } from "@/components/auth-sync";
import { getLang, getT } from "@/lib/i18n";
import { pick, translator } from "@/lib/i18n-dict";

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
        <p className="text-muted">{t("reg.free", { price: rupees(pricePaise("registration")) })}</p>
      </div>
      <div className="card p-5 md:p-7">
        <RegisterForm lang={lang} strings={pick(lang, REGISTER_KEYS)} />
      </div>
      {/* For people new to phones and forms: a person can help, one tap away. */}
      <p className="text-sm text-muted text-center flex flex-wrap items-center justify-center gap-x-1.5">
        <Phone size={14} aria-hidden="true" />{t("reg.help")}{" "}
        <a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="font-semibold whitespace-nowrap">{BUSINESS.phone}</a>
        <span>({t("reg.helpHours")})</span>
      </p>
    </AuthShell>
  );
}
