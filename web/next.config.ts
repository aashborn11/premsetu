import type { NextConfig } from "next";

// The Content-Security-Policy is set per request, with a nonce, in proxy.ts (lib/csp.ts).

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Photos are cropped and shrunk in the browser (well under 1 MB); this covers uploads without JavaScript.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  // Demo mode builds its database from these files at start-up.
  outputFileTracingIncludes: { "/**": ["./supabase/**/*.sql", "./supabase/demo-photos/*.webp", "./public/art/scenes/share-card.jpg", "./public/fonts/*.woff", "./public/brand/*.png", "./node_modules/@electric-sql/pglite/dist/**/*"] },
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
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
