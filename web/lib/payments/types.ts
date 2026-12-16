// The contract every payment gateway implements (same shape as Guild Press's
// lib/payments, trimmed to what a one-time membership needs). Pages and the
// database never change when a gateway is added: only a new file here.

export type OrderInput = {
  orderId: string; // our id, "ps_<uuid>", also used as the gateway's order id
  amountPaise: number;
  customer: { id: string; name: string; email: string; phone: string };
};

/** A payment result the server has verified itself (signature or gateway API). */
export type VerifiedPayment = {
  orderId: string;
  status: "paid" | "failed" | "pending";
  amountPaise: number;
  currency: string;
};

export interface PaymentProvider {
  name: "mock" | "cashfree";
  /** Creates the order at the gateway and returns where to send the browser. */
  createOrder(input: OrderInput): Promise<{ checkoutUrl: string }>;
  /** Checks the webhook signature on the raw body. Null when it is not valid. */
  verifyWebhook(rawBody: string, headers: Headers): VerifiedPayment | null;
  /** Asks the gateway directly (with our secret) what happened to an order. */
  fetchOrder(orderId: string): Promise<VerifiedPayment | null>;
}

export const ORDER_ID = /^ps_[0-9a-f]{32}$/;
