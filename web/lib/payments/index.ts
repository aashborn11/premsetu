import "server-only";
import { randomUUID } from "node:crypto";
import { env } from "../env";
import { completeOrder, getOrder, markOrderFailed, recordOrder } from "../data";
import { createCashfreeProvider } from "./cashfree";
import { createMockProvider } from "./mock";
import type { PaymentProvider, VerifiedPayment } from "./types";

const g = globalThis as unknown as { __psPay?: ReturnType<typeof build> };

function build() {
  const e = env();
  if (e.PAYMENT_PROVIDER === "cashfree") {
    return createCashfreeProvider({
      appId: e.CASHFREE_APP_ID!,
      secretKey: e.CASHFREE_SECRET_KEY!,
      environment: e.CASHFREE_ENV,
      siteUrl: e.SITE_URL,
    });
  }
  return createMockProvider(e.SESSION_SECRET, e.SITE_URL);
}

export function payments(): PaymentProvider {
  g.__psPay ??= build();
  return g.__psPay;
}

export function cashfree() {
  const p = payments();
  return p.name === "cashfree" ? (p as ReturnType<typeof createCashfreeProvider>) : null;
}

/** The price is decided here, on the server. The browser never sends an amount. */
export async function startMembershipCheckout(customer: { id: string; name: string; email: string; phone: string }) {
  const amountPaise = env().MEMBERSHIP_PRICE_PAISE;
  const orderId = `ps_${randomUUID().replace(/-/g, "")}`;
  await recordOrder(customer.id, payments().name, orderId, amountPaise);
  const { checkoutUrl } = await payments().createOrder({ orderId, amountPaise, customer });
  return checkoutUrl;
}

/**
 * Applies a verified result. Membership is granted only when the gateway says
 * paid AND the amount and currency match what we recorded for that order.
 * Returns the user id that became a member, or null.
 */
export async function applyVerifiedPayment(v: VerifiedPayment): Promise<string | null> {
  const order = await getOrder(v.orderId);
  if (!order) return null;
  if (v.status === "failed") {
    await markOrderFailed(v.orderId);
    return null;
  }
  if (v.status !== "paid") return null;
  if (v.amountPaise !== order.amount_paise || v.currency !== "INR") return null;
  return completeOrder(v.orderId);
}
