import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const site = siteUrl();
  return {
    // Profiles are people: never offered to search engines.
    rules: { userAgent: "*", allow: "/", disallow: ["/p/", "/id", "/offline", "/me", "/f/", "/admin", "/pay/", "/api/"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
