// The Content-Security-Policy, built for each page request with a fresh nonce (proxy.ts).
// Only scripts from this site, scripts carrying this request's nonce (Next.js adds it to its
// own inline scripts) and, when Cashfree is the gateway, Cashfree's SDK may run. An injected
// <script> without the nonce is blocked, which is the point of a nonce over 'unsafe-inline'.
export function buildCsp(nonce: string): string {
  const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host : null;
  const cashfree = process.env.PAYMENT_PROVIDER === "cashfree";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'` +
      (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") +
      (cashfree ? " https://sdk.cashfree.com" : ""),
    // Style sheets and <style> elements: this site's own files, or carrying the nonce. Only style="" attributes
    // (used for computed colours and sizes) may be inline; they cannot run code.
    `style-src 'self' 'nonce-${nonce}'`,
    `style-src-elem 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' data: blob:${supabaseHost ? ` https://${supabaseHost}` : ""}`,
    "font-src 'self'",
    `connect-src 'self'${supabaseHost ? ` https://${supabaseHost} wss://${supabaseHost}` : ""}${cashfree ? " https://*.cashfree.com" : ""}`,
    `frame-src ${cashfree ? "https://*.cashfree.com" : "'none'"}`,
    "frame-ancestors 'none'",
    "form-action 'self'",
    "upgrade-insecure-requests",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");
}
