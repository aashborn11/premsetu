import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { env } from "@/lib/env";
import { rupees } from "@/lib/fields";
import { currentViewer } from "@/lib/session";
import { startCheckoutAction } from "@/app/actions";
import { SubmitButton } from "@/components/submit-button";
import { getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("nav.membership") };
}
export const dynamic = "force-dynamic";


export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, v, t] = await Promise.all([searchParams, currentViewer(), getT()]);
  const FREE = [t("mem.f1"), t("mem.f2"), t("mem.f3")];
  const MEMBER = [t("mem.m1"), t("mem.m2"), t("mem.m3"), t("mem.m4")];
  const price = rupees(env().MEMBERSHIP_PRICE_PAISE);
  const mock = env().PAYMENT_PROVIDER === "mock";

  return (
    <div className="container-page py-12 grid gap-10">
      <div className="grid gap-3 max-w-2xl">
        <h1 className="text-3xl md:text-4xl font-semibold">{t("mem.title", { price })}</h1>
        <p className="text-lg text-muted">{t("mem.lead")}</p>
      </div>

      {status === "failed" && <p className="notice notice-bad" role="alert">{t("mem.failed")}</p>}
      {status === "pending" && <p className="notice notice-warn" role="status">{t("mem.pending")}</p>}

      <div className="grid gap-6 md:grid-cols-2 items-start">
        <section className="card p-6 grid gap-4" aria-labelledby="free">
          <h2 id="free" className="text-xl font-semibold">{t("mem.free")}</h2>
          <ul className="grid gap-2">
            {FREE.map((t) => <li key={t} className="flex gap-2"><Check size={18} className="text-muted mt-0.5 shrink-0" aria-hidden="true" />{t}</li>)}
          </ul>
        </section>
        <section className="card p-6 grid gap-4 border-rose" aria-labelledby="member">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="member" className="text-xl font-semibold">{t("mem.member")}</h2>
            <p><span className="text-3xl font-bold">{price}</span> <span className="text-muted">{t("home.once")}</span></p>
          </div>
          <ul className="grid gap-2">
            {MEMBER.map((t) => <li key={t} className="flex gap-2"><Check size={18} className="text-ok mt-0.5 shrink-0" aria-hidden="true" />{t}</li>)}
          </ul>
          {v?.isMember ? (
            <p className="notice notice-ok">{t("mem.youAre")} <Link href="/browse">{t("nav.browse")}</Link></p>
          ) : v ? (
            <form action={startCheckoutAction} className="grid gap-2">
              <SubmitButton pending={t("mem.opening")}>{t("mem.pay", { price })}</SubmitButton>
              <p className="hint">
                {mock
                  ? t("mem.test")
                  : t("mem.cashfree")}
              </p>
            </form>
          ) : (
            <div className="grid gap-2">
              <Link href="/register" className="btn btn-primary">{t("mem.createFirst")}</Link>
              <p className="hint">{t("mem.haveOne")} <Link href="/login?next=/membership">{t("nav.login")}</Link></p>
            </div>
          )}
        </section>
      </div>

      <section className="max-w-2xl grid gap-2 text-muted" aria-label="About payment">
        <p>{t("mem.about1")}</p>
        <p>{t("mem.about2a")} <Link href="/refund">{t("mem.about2b")}</Link> {t("mem.about2c")}</p>
      </section>
    </div>
  );
}
