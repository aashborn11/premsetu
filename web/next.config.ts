import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host
  : null;

// Cashfree's checkout script is allowed only when Cashfree is the provider.
const cashfree = process.env.PAYMENT_PROVIDER === "cashfree";

const csp = [
  "default-src 'self'",
  // Next.js needs inline scripts for hydration; no other third-party scripts are loaded.
  "script-src 'self' 'unsafe-inline'" +
    (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") +
    (cashfree ? " https://sdk.cashfree.com" : ""),
  "style-src 'self' 'unsafe-inline'",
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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Photos are cropped and shrunk in the browser (well under 1 MB); this covers uploads without JavaScript.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  // Demo mode builds its database from these files at start-up.
  outputFileTracingIncludes: { "/**": ["./supabase/**/*.sql", "./supabase/demo-photos/*.webp", "./node_modules/@electric-sql/pglite/dist/**/*"] },
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
