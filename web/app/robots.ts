import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  return {
    // Profiles are people: never offered to search engines.
    rules: { userAgent: "*", allow: "/", disallow: ["/p/", "/me", "/admin", "/pay/", "/api/"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
