import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { env } from "@/lib/env";
import { getOrder } from "@/lib/data";
import { rupees } from "@/lib/fields";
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
  const session = await cf.checkoutSession(orderId);

  return (
    <div className="container-narrow max-w-md py-14 grid gap-6">
      <div className="card p-6 grid gap-2 text-center">
        <p className="text-muted">PremSetu membership</p>
        <p className="text-5xl font-bold">{rupees(order.amount_paise)}</p>
        <p className="text-sm text-muted">Paid once. Never renews.</p>
      </div>
      {session?.orderStatus === "ACTIVE" ? (
        <CashfreeCheckout paymentSessionId={session.paymentSessionId} mode={env().CASHFREE_ENV} />
      ) : (
        <p className="notice notice-warn">
          This payment can&apos;t be opened now. <Link href="/membership">Start again</Link>
        </p>
      )}
    </div>
  );
}
