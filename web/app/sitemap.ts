import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

// Public information pages only. Profiles are deliberately left out.
export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  return ["", "/how-it-works", "/guna-milan", "/verified", "/membership", "/about", "/safety", "/contact", "/terms", "/privacy", "/refund", "/delivery", "/register"].map((path) => ({
    url: `${site}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
}
