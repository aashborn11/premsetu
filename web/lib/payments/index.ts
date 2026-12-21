import "server-only";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { env } from "../env";
import { notifyMemberSafely } from "../notify";
import { completeOrder, getOrder, markOrderFailed, recordOrder } from "../data";
import { createCashfreeProvider } from "./cashfree";
import { createMockProvider } from "./mock";
import type { PaymentProvider, VerifiedPayment } from "./types";
import { pricePaise, type Product } from "../plans";

const g = globalThis as unknown as { __psPay?: PaymentProvider };

function build(): PaymentProvider {
  const e = env();
  if (e.PAYMENT_PROVIDER === "none") throw new Error("No payment gateway is set up (PAYMENT_PROVIDER=none)");
  if (e.PAYMENT_PROVIDER === "cashfree") {
    return createCashfreeProvider({
      appId: e.CASHFREE_APP_ID!,
      secretKey: e.CASHFREE_SECRET_KEY!,
      environment: e.CASHFREE_ENV,
      siteUrl: e.SITE_URL,
    });
  }
  return createMockProvider(e.SESSION_SECRET);
}

/** True when members can pay through a gateway (Cashfree, or the test gateway locally). */
export function gatewayEnabled(): boolean {
  return env().PAYMENT_PROVIDER !== "none";
}

export function payments(): PaymentProvider {
  g.__psPay ??= build();
  return g.__psPay;
}

export function cashfree() {
  if (!gatewayEnabled()) return null;
  const p = payments();
  return p.name === "cashfree" ? (p as ReturnType<typeof createCashfreeProvider>) : null;
}

/** The price is decided here, on the server, from the product. The browser never sends an amount. */
export async function startMembershipCheckout(customer: { id: string; name: string; email: string; phone: string }, product: Product) {
  const amountPaise = pricePaise(product);
  const orderId = `ps_${randomUUID().replace(/-/g, "")}`;
  await recordOrder(customer.id, payments().name, orderId, amountPaise, product);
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
  const uid = await completeOrder(v.orderId);
  // The "you are a member" mail is for plans; the registration fee only lets the profile go for review.
  if (uid && order.product !== "registration") after(() => notifyMemberSafely(uid));
  return uid;
}
