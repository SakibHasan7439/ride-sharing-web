import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Public pages only. Signed-in routes are excluded and disallowed in robots. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  return [
    { url: siteUrl, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/register`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${siteUrl}/login`, changeFrequency: "yearly", priority: 0.4 },
  ];
}
