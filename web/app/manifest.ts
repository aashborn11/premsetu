import type { MetadataRoute } from "next";

// Lets people add PremSetu to their phone's home screen; it opens like an app (with the bottom tabs).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PremSetu: matrimony for every Indian family",
    short_name: "PremSetu",
    description: "Checked profiles. Phone numbers stay private until both families say yes.",
    start_url: "/me",
    scope: "/",
    display: "standalone",
    background_color: "#fbf8f7",
    theme_color: "#4a2a6e",
    lang: "en-IN",
    categories: ["lifestyle", "social"],
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/brand/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
