import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { env } from "@/lib/env";
import { getOrder } from "@/lib/data";
import { getLang, getT } from "@/lib/i18n";
import { pick } from "@/lib/i18n-dict";
import { PAY_KEYS } from "@/lib/i18n-keys";
import { PaySummary } from "@/components/pay-summary";
import { Toran } from "@/components/festive";
import { cashfree } from "@/lib/payments";
import { ORDER_ID } from "@/lib/payments/types";
import { requireViewer } from "@/lib/session";
import { CashfreeCheckout } from "./cashfree-checkout";

export const metadata: Metadata = { title: "Pay for membership", robots: { index: false } };

export default async function CashfreePayPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const cf = cashfree();
  if (!cf || !ORDER_ID.test(orderId)) notFound();
  const v = await requireViewer("/membership");
  const order = await getOrder(orderId);
  if (!order || order.user_id !== v.id) notFound();
  if (order.status === "paid") redirect("/me?paid=1");
  const [session, t, lang] = await Promise.all([cf.checkoutSession(orderId), getT(), getLang()]);

  return (
    <div className="bg-glow">
    <Toran />
    <div className="container-narrow max-w-md pt-6 pb-14">
    <div className="card p-6 grid gap-6">
      <PaySummary product={order.product} paise={order.amount_paise} t={t} />
      {session?.orderStatus === "ACTIVE" ? (
        <CashfreeCheckout paymentSessionId={session.paymentSessionId} mode={env().CASHFREE_ENV} s={pick(lang, PAY_KEYS)} />
      ) : (
        <p className="notice notice-warn">
          {t("pay.stale")} <Link href="/membership">{t("pay.again")}</Link>
        </p>
      )}
    </div>
    </div>
    </div>
  );
}
