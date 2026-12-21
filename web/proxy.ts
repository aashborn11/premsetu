import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { buildCsp } from "./lib/csp";

// Every page request:
// 1. A fresh nonce and the Content-Security-Policy built with it. The policy goes on the
//    request too, so Next.js puts the nonce on the scripts it writes into the page.
// 2. Supabase mode only: refreshes the login cookie before pages render, so a session that
//    expired while the tab was open is renewed instead of dropped. Local mode uses its own
//    signed cookie and needs nothing here.
export async function proxy(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const pass = () => {
    const r = NextResponse.next({ request: { headers } });
    r.headers.set("Content-Security-Policy", csp);
    return r;
  };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (process.env.PREMSETU_MODE !== "supabase" || !url || !key) return pass();

  let res = pass();
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) req.cookies.set(name, value);
        // Carry the refreshed cookies into this request's headers too, as the Supabase guide does.
        headers.set("cookie", req.cookies.toString());
        res = pass();
        for (const { name, value, options } of list) res.cookies.set(name, value, options);
      },
    },
  });
  await sb.auth.getUser();
  return res;
}

export const config = {
  matcher: [{
    source: "/((?!_next/static|_next/image|icon.png|apple-icon.png|brand/|art/|api/payments/webhook).*)",
    // Link prefetches don't render a page, so they need no nonce.
    missing: [{ type: "header", key: "next-router-prefetch" }, { type: "header", key: "purpose", value: "prefetch" }],
  }],
};
