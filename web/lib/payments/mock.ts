import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentProvider, VerifiedPayment } from "./types";
import { ORDER_ID } from "./types";

// A stand-in gateway for development and tests. It never charges anyone and
// refuses to run in production (see lib/env.ts). Its "webhook" is signed with
// SESSION_SECRET exactly the way a real gateway signs with its own secret, so
// the whole verify → complete path is exercised.

export function mockSignature(secret: string, rawBody: string) {
  return createHmac("sha256", secret).update(rawBody).digest("base64");
}

// The checkout link is a path on this same site, so it works on any host (Vercel previews too).
export function createMockProvider(secret: string): PaymentProvider {
  const orders = new Map<string, VerifiedPayment>();
  return {
    name: "mock",
    async createOrder({ orderId, amountPaise }) {
      orders.set(orderId, { orderId, status: "pending", amountPaise, currency: "INR" });
      return { checkoutUrl: `/pay/mock/${orderId}` };
    },
    verifyWebhook(rawBody, headers) {
      const sig = headers.get("x-mock-signature") ?? "";
      const want = Buffer.from(mockSignature(secret, rawBody));
      const got = Buffer.from(sig);
      if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
      let body: { orderId?: unknown; status?: unknown; amountPaise?: unknown; currency?: unknown };
      try {
        body = JSON.parse(rawBody);
      } catch {
        return null;
      }
      if (typeof body.orderId !== "string" || !ORDER_ID.test(body.orderId)) return null;
      if (body.status !== "paid" && body.status !== "failed") return null;
      if (typeof body.amountPaise !== "number") return null;
      return { orderId: body.orderId, status: body.status, amountPaise: body.amountPaise, currency: String(body.currency ?? "INR") };
    },
    async fetchOrder(orderId) {
      return orders.get(orderId) ?? null;
    },
  };
}
