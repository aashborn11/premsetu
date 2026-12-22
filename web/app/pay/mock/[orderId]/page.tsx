import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { env } from "@/lib/env";
import { getOrder } from "@/lib/data";
import { getT } from "@/lib/i18n";
import { PaySummary } from "@/components/pay-summary";
import { Toran } from "@/components/festive";
import { mockSignature } from "@/lib/payments/mock";
import { applyVerifiedPayment, payments } from "@/lib/payments";
import { ORDER_ID } from "@/lib/payments/types";
import { requireViewer } from "@/lib/session";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

// The test gateway's "hosted page". It exists only with PAYMENT_PROVIDER=mock.
// Pressing a button signs a webhook body the way Cashfree would and runs the real
// verify-and-activate code on it. In-process, not over HTTP: on Vercel the demo's
// in-memory database lives in one server instance, and a request to our own URL can
// land on another instance that has never seen this order.
export default async function MockPayPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (env().PAYMENT_PROVIDER !== "mock" || !ORDER_ID.test(orderId)) notFound();
  const v = await requireViewer("/membership");
  const order = await getOrder(orderId);
  if (!order || order.user_id !== v.id) notFound();
  if (order.status === "paid") redirect("/me");
  const t = await getT();

  async function finish(fd: FormData) {
    "use server";
    const result = fd.get("result") === "paid" ? "paid" : "failed";
    const body = JSON.stringify({ orderId, status: result, amountPaise: order!.amount_paise, currency: "INR" });
    const headers = new Headers({ "content-type": "application/json", "x-mock-signature": mockSignature(env().SESSION_SECRET, body) });
    const verified = payments().verifyWebhook(body, headers);
    if (!verified) throw new Error("The test webhook was rejected.");
    await applyVerifiedPayment(verified);
    redirect(result === "paid" ? (order!.product === "registration" ? "/me?registered=1" : "/me?paid=1") : "/membership?status=failed");
  }

  return (
    <div className="bg-glow">
    <Toran />
    <div className="container-narrow max-w-md pt-6 pb-14 grid gap-5">
      <p className="notice notice-warn">Test payment page. No money moves. In production this is Cashfree&apos;s page.</p>
      <div className="card p-6 grid gap-6 text-center">
        <PaySummary product={order.product} paise={order.amount_paise} t={t} />
        <form action={finish} className="grid gap-2">
          <SubmitButton name="result" value="paid" pending="Paying…">Pay (test)</SubmitButton>
          <SubmitButton name="result" value="failed" className="btn btn-secondary" pending="…">Make it fail</SubmitButton>
        </form>
      </div>
    </div>
    </div>
  );
}
