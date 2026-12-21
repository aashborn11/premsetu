import { NextResponse } from "next/server";
import { getOrder } from "@/lib/data";
import { env } from "@/lib/env";
import { applyVerifiedPayment, gatewayEnabled, payments } from "@/lib/payments";
import { ORDER_ID } from "@/lib/payments/types";
import { getUser } from "@/lib/auth";
import { takeRate } from "@/lib/rate";

// Where the gateway sends the browser back. The URL itself proves nothing (anyone
// can type it), so we ask the gateway directly, with our secret, what happened.
// This also covers a webhook that was lost or is late.
export async function GET(req: Request) {
  const site = env().SITE_URL;
  const orderId = new URL(req.url).searchParams.get("order_id") ?? "";
  const user = await getUser();
  if (!user || !ORDER_ID.test(orderId)) return NextResponse.redirect(`${site}/membership`);
  const order = await getOrder(orderId);
  if (!order || order.user_id !== user.id) return NextResponse.redirect(`${site}/membership`);
  // Registration lands on its own notice ("Registration done…"); a plan on "You are a member".
  const done = `${site}/me?${order.product === "registration" ? "registered" : "paid"}=1`;
  if (order.status === "paid") return NextResponse.redirect(done);
  if (!gatewayEnabled() || order.provider === "upi") return NextResponse.redirect(`${site}/membership`);

  if (!(await takeRate("payReturn", user.id))) return NextResponse.redirect(`${site}/membership?status=pending`);
  let result;
  try {
    result = await payments().fetchOrder(orderId);
  } catch {
    return NextResponse.redirect(`${site}/membership?status=pending`);
  }
  if (!result) return NextResponse.redirect(`${site}/membership?status=failed`);
  const became = await applyVerifiedPayment(result);
  if (became) return NextResponse.redirect(done);
  return NextResponse.redirect(`${site}/membership?status=${result.status === "failed" ? "failed" : "pending"}`);
}
