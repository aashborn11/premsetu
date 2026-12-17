import type { MetadataRoute } from "next";

// Public information pages only. Profiles are deliberately left out.
export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  return ["", "/membership", "/about", "/safety", "/contact", "/terms", "/privacy", "/refund", "/delivery", "/register"].map((path) => ({
    url: `${site}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
}
