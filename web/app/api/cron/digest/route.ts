import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { sendDigests } from "@/lib/notify";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Vercel Cron, once a day (vercel.json). Only Vercel, holding CRON_SECRET, may start it. */
export async function GET(req: Request) {
  const secret = env().CRON_SECRET;
  const noStore = { headers: { "cache-control": "no-store" } };
  if (!secret) return NextResponse.json({ error: "off" }, { status: 503, ...noStore });
  if (!same(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ error: "no" }, { status: 401, ...noStore });
  const sent = await sendDigests();
  return NextResponse.json({ sent }, noStore);
}
