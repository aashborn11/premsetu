import type { MetadataRoute } from "next";

// Lets people add PremSetu to their phone's home screen; it opens like an app (with the bottom tabs).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PremSetu: matrimony for every Indian family",
    short_name: "PremSetu",
    description: "Checked profiles, private numbers until both say yes, ₹499 once.",
    start_url: "/me",
    scope: "/",
    display: "standalone",
    background_color: "#fcf8f6",
    theme_color: "#b0164f",
    lang: "en-IN",
    categories: ["lifestyle", "social"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/app-icon/192", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
