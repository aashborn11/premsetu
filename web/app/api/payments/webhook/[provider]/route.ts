import { NextResponse } from "next/server";
import { applyVerifiedPayment, gatewayEnabled, payments } from "@/lib/payments";

// Gateway → our server. The signature is checked on the raw body before
// anything is read; an unsigned or tampered request changes nothing.
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!gatewayEnabled()) return NextResponse.json({ error: "unknown provider" }, { status: 404 });
  const p = payments();
  if (provider !== p.name) return NextResponse.json({ error: "unknown provider" }, { status: 404 });
  const raw = await req.text();
  const verified = p.verifyWebhook(raw, req.headers);
  if (!verified) return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  await applyVerifiedPayment(verified);
  // Always 200 for a valid signature, so the gateway stops retrying.
  return NextResponse.json({ ok: true });
}
