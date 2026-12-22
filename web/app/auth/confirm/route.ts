import { NextResponse, type NextRequest } from "next/server";
import { completeEmailLink } from "@/lib/auth";
import { safePath } from "@/lib/safe-path";

// Supabase mode: links in Supabase's emails (confirm sign-up, reset password) land here. The code or token
// becomes a session, then the person goes on to `next` (same-site paths only). Local mode never uses it.
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const raw = url.searchParams.get("next") ?? "/me";
  const next = safePath(raw, "/me");
  const ok = await completeEmailLink(url.searchParams);
  const to = ok ? next : next === "/reset" ? "/reset?expired=1" : "/login?link=old";
  return NextResponse.redirect(new URL(to, url.origin));
}
