import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentProvider, VerifiedPayment } from "./types";
import { ORDER_ID } from "./types";

// Cashfree Payment Gateway (PG API). Details reused from Guild Press's
// lib/payments/cashfree-core.ts, which was tested against the sandbox:
//   - API version header 2026-01-01; sandbox and production base URLs below
//   - webhook signature = base64(HMAC-SHA256(secret, x-webhook-timestamp + rawBody))
//   - x-webhook-timestamp is epoch milliseconds
//   - checkout opens with the JS SDK and the order's payment_session_id

export const CASHFREE_API_VERSION = "2026-01-01";
const BASE = { sandbox: "https://sandbox.cashfree.com/pg", production: "https://api.cashfree.com/pg" } as const;
const WEBHOOK_TOLERANCE_MS = 24 * 60 * 60 * 1000; // Cashfree retries for up to a day

type Json = Record<string, unknown>;

export function cashfreeSignature(secret: string, timestamp: string, rawBody: string) {
  return createHmac("sha256", secret).update(timestamp + rawBody).digest("base64");
}

const toPaise = (rupees: unknown) => (typeof rupees === "number" && Number.isFinite(rupees) ? Math.round(rupees * 100) : null);

function mapStatus(s: unknown): VerifiedPayment["status"] | null {
  if (s === "SUCCESS") return "paid";
  if (s === "PENDING" || s === "NOT_ATTEMPTED") return "pending";
  if (s === "FAILED" || s === "USER_DROPPED" || s === "CANCELLED" || s === "VOID") return "failed";
  return null;
}

export type CashfreeOptions = {
  appId: string;
  secretKey: string;
  environment: "sandbox" | "production";
  siteUrl: string;
};

export function createCashfreeProvider(o: CashfreeOptions): PaymentProvider & {
  checkoutSession(orderId: string): Promise<{ paymentSessionId: string; orderStatus: string } | null>;
} {
  const base = BASE[o.environment];
  const site = o.siteUrl.replace(/\/$/, "");

  async function request(method: "GET" | "POST", path: string, body?: Json, idempotencyKey?: string) {
    const headers: Record<string, string> = {
      "x-api-version": CASHFREE_API_VERSION,
      "x-client-id": o.appId,
      "x-client-secret": o.secretKey,
      accept: "application/json",
    };
    if (body) headers["content-type"] = "application/json";
    if (idempotencyKey) headers["x-idempotency-key"] = idempotencyKey;
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }
    return { status: res.status, ok: res.ok, body: parsed };
  }

  return {
    name: "cashfree",

    async createOrder({ orderId, amountPaise, customer }) {
      const phone = customer.phone.replace(/\D/g, "").slice(-10);
      const meta: Json = { return_url: `${site}/api/payments/return?order_id=${orderId}` };
      // Cashfree only accepts https notify URLs; local dev relies on the return check.
      if (site.startsWith("https://")) meta.notify_url = `${site}/api/payments/webhook/cashfree`;
      const r = await request("POST", "/orders", {
        order_id: orderId,
        order_amount: amountPaise / 100,
        order_currency: "INR",
        customer_details: {
          customer_id: `ps${customer.id.replace(/-/g, "")}`,
          customer_phone: phone,
          customer_email: customer.email,
          customer_name: customer.name.slice(0, 100),
        },
        order_meta: meta,
        order_note: "PremSetu membership",
      }, orderId);
      const exists = r.status === 409 && (r.body as Json | null)?.code === "order_already_exists";
      if (!r.ok && !exists) throw new Error(`Cashfree could not create the order (${r.status}).`);
      return { checkoutUrl: `${site}/pay/cashfree/${orderId}` };
    },

    verifyWebhook(rawBody, headers) {
      const signature = headers.get("x-webhook-signature") ?? "";
      const timestamp = headers.get("x-webhook-timestamp") ?? "";
      if (!signature || !/^\d{10,16}$/.test(timestamp)) return null;
      const want = Buffer.from(cashfreeSignature(o.secretKey, timestamp, rawBody));
      const got = Buffer.from(signature);
      if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
      if (Math.abs(Date.now() - Number(timestamp)) > WEBHOOK_TOLERANCE_MS) return null;
      let body: { type?: unknown; data?: { order?: Json; payment?: Json } };
      try {
        body = JSON.parse(rawBody);
      } catch {
        return null;
      }
      if (body.type !== "PAYMENT_SUCCESS_WEBHOOK" && body.type !== "PAYMENT_FAILED_WEBHOOK") return null;
      const orderId = body.data?.order?.order_id;
      const status = mapStatus(body.data?.payment?.payment_status);
      const amountPaise = toPaise(body.data?.payment?.payment_amount);
      if (typeof orderId !== "string" || !ORDER_ID.test(orderId) || !status || amountPaise === null) return null;
      const currency = String(body.data?.payment?.payment_currency ?? "INR");
      return { orderId, status, amountPaise, currency };
    },

    async fetchOrder(orderId) {
      if (!ORDER_ID.test(orderId)) return null;
      const r = await request("GET", `/orders/${orderId}/payments`);
      if (r.status === 404) return null;
      if (!r.ok || !Array.isArray(r.body)) throw new Error(`Cashfree could not be reached (${r.status}).`);
      const payments = (r.body as Json[])
        .map((p) => ({ status: mapStatus(p.payment_status), amountPaise: toPaise(p.payment_amount), currency: String(p.payment_currency ?? "INR") }))
        .filter((p): p is { status: VerifiedPayment["status"]; amountPaise: number; currency: string } => !!p.status && p.amountPaise !== null);
      // A captured payment wins, then one still in progress, then the latest failure.
      const pick = payments.find((p) => p.status === "paid") ?? payments.find((p) => p.status === "pending") ?? payments.at(-1);
      return pick ? { orderId, ...pick } : { orderId, status: "pending", amountPaise: 0, currency: "INR" };
    },

    async checkoutSession(orderId) {
      if (!ORDER_ID.test(orderId)) return null;
      const r = await request("GET", `/orders/${orderId}`);
      const b = r.body as Json | null;
      if (!r.ok || !b || typeof b.payment_session_id !== "string") return null;
      return { paymentSessionId: b.payment_session_id, orderStatus: String(b.order_status ?? "") };
    },
  };
}
